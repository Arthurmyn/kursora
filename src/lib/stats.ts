import { BUILT_IN_TOPICS } from "./constants";
import { addDays, dayKey, lastNDays } from "./dates";
import { isDue } from "./srs";
import type { Activity, AppData, Progress, Status, VocabItem } from "./types";

export const statusOf = (d: Pick<AppData, "progress">, id: string): Status => d.progress[id]?.status ?? "new";

export function allTopics(d: Pick<AppData, "items" | "customTopics">): string[] {
  const set = new Map<string, string>();
  for (const t of [...BUILT_IN_TOPICS, ...d.customTopics, ...d.items.map((i) => i.topic)]) {
    if (t && !set.has(t.toLowerCase())) set.set(t.toLowerCase(), t);
  }
  return [...set.values()];
}

export function dueItems(d: Pick<AppData, "items" | "progress">, now = new Date()): VocabItem[] {
  return d.items
    .filter((i) => isDue(d.progress[i.id], now))
    .sort((a, b) => (d.progress[a.id]!.nextReview! < d.progress[b.id]!.nextReview! ? -1 : 1));
}

export function statusCounts(d: Pick<AppData, "items" | "progress">): Record<Status, number> {
  const c: Record<Status, number> = { new: 0, learning: 0, review: 0, mastered: 0 };
  for (const i of d.items) c[statusOf(d, i.id)]++;
  return c;
}

export function countByDay(activity: Activity[], kind: Activity["kind"]): Map<string, number> {
  const m = new Map<string, number>();
  for (const a of activity) if (a.kind === kind) m.set(a.day, (m.get(a.day) ?? 0) + 1);
  return m;
}

export function learnedByDay(d: Pick<AppData, "items" | "progress">): Map<string, number> {
  const ids = new Set(d.items.map((i) => i.id));
  const m = new Map<string, number>();
  for (const [id, p] of Object.entries(d.progress)) {
    if (!ids.has(id) || !p.learnedAt) continue;
    const k = dayKey(p.learnedAt);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export function activeDays(activity: Activity[]): Set<string> {
  const s = new Set<string>();
  for (const a of activity) if (a.kind === "learned" || a.kind === "review" || a.kind === "sentence" || a.kind === "test") s.add(a.day);
  return s;
}

export function streaks(activity: Activity[], now = new Date()): { current: number; longest: number } {
  const days = activeDays(activity);
  let current = 0;
  let cursor = now;
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  while (days.has(dayKey(cursor))) {
    current++;
    cursor = addDays(cursor, -1);
  }
  const sorted = [...days].sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of sorted) {
    run = prev && dayKey(addDays(new Date(prev + "T12:00:00"), 1)) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = k;
  }
  return { current, longest: Math.max(longest, current) };
}

export function todayCounts(d: Pick<AppData, "items" | "progress" | "activity">, now = new Date()) {
  const key = dayKey(now);
  const learned = learnedByDay(d).get(key) ?? 0;
  const reviews = countByDay(d.activity, "review").get(key) ?? 0;
  return { learned, reviews };
}

export function topicProgress(d: Pick<AppData, "items" | "progress">) {
  const m = new Map<string, { topic: string; total: number; started: number; mastered: number }>();
  for (const i of d.items) {
    const row = m.get(i.topic) ?? { topic: i.topic, total: 0, started: 0, mastered: 0 };
    const st = statusOf(d, i.id);
    row.total++;
    if (st !== "new") row.started++;
    if (st === "mastered") row.mastered++;
    m.set(i.topic, row);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}

/** Words the user struggles with: more failures than a quiet pass, or an open mistake. */
export function needsPractice(d: Pick<AppData, "items" | "progress" | "sentences">, limit = 6) {
  const open = new Set(d.sentences.filter((s) => s.status === "needs-improvement" && !s.resolved).map((s) => s.itemId));
  const scored = d.items
    .map((item) => {
      const p: Progress | undefined = d.progress[item.id];
      const score = (p?.failures ?? 0) * 2 + (p?.streakFails ?? 0) * 2 + (open.has(item.id) ? 3 : 0) - (p?.successes ?? 0) * 0.5;
      const reason = open.has(item.id) ? "Open mistake" : (p?.failures ?? 0) > 0 ? `${p!.failures} failed review${p!.failures > 1 ? "s" : ""}` : "";
      return { item, score, reason };
    })
    .filter((x) => x.reason && x.score > 0 && d.progress[x.item.id]?.status !== "mastered");
  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export { lastNDays };
