import { overallBand } from "./tests/scoring";
import type { AppData, PracticeResult, Profile, SkillKey } from "./types";

export const SKILLS: { key: SkillKey; label: string }[] = [
  { key: "listening", label: "Listening" },
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
  { key: "speaking", label: "Speaking" },
];

export const defaultProfile = (): Profile => ({ name: "", examType: "academic", examDate: "", reason: "", target: 7, targets: {}, manual: {} });

export type BandSource = "tests" | "manual" | "none";
export interface Current { band: number | null; source: BandSource; at?: string }

const round = (n: number) => Math.round(n * 2) / 2;

/** Bands of finished Listening and Reading tests, newest first. Writing and Speaking are not scored by Kursora. */
export function testBands(d: Pick<AppData, "attempts">, skill: SkillKey): { band: number; at: string }[] {
  if (skill !== "listening" && skill !== "reading") return [];
  return d.attempts
    .filter((a) => a.section === skill && a.band !== null)
    .map((a) => ({ band: a.band as number, at: a.finishedAt }))
    .sort((a, b) => (a.at < b.at ? 1 : -1));
}

/**
 * Where you are now: the average of your last three test results, or the band you entered by hand,
 * whichever is more recent.
 */
export function currentBand(d: Pick<AppData, "attempts" | "settings">, skill: SkillKey): Current {
  const tests = testBands(d, skill);
  const manual = d.settings.profile?.manual[skill];
  const measured = tests.length ? { band: round(tests.slice(0, 3).reduce((a, t) => a + t.band, 0) / Math.min(3, tests.length)), at: tests[0].at } : null;
  if (manual && (!measured || manual.at > measured.at)) return { band: manual.band, source: "manual", at: manual.at };
  if (measured) return { band: measured.band, source: "tests", at: measured.at };
  return { band: null, source: "none" };
}

export const targetFor = (p: Profile, skill: SkillKey) => p.targets[skill] ?? p.target;

export function overallCurrent(d: Pick<AppData, "attempts" | "settings">): { band: number | null; fromLevelCheck: boolean } {
  const own = overallBand(SKILLS.map((s) => currentBand(d, s.key).band));
  if (own !== null) return { band: own, fromLevelCheck: false };
  const lv = d.settings.profile?.level;
  return { band: lv ? lv.band : null, fromLevelCheck: !!lv };
}

export function daysUntil(date: string, now = new Date()): number | null {
  if (!date) return null;
  const [y, m, day] = date.split("-").map(Number);
  const ms = new Date(y, m - 1, day).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round(ms / 86_400_000);
}

/** New words per day needed to start every remaining new word before the exam. */
export function wordsPerDay(newLeft: number, daysLeft: number | null): number | null {
  if (daysLeft === null || daysLeft <= 0 || newLeft <= 0) return null;
  return Math.ceil(newLeft / daysLeft);
}

export interface SectionPlan { skill: SkillKey; gap: number | null; sessions: { text: string; href: string }[] }

/** A weekly plan weighted by the size of each gap. Plain rules, nothing hidden. */
export function weeklyPlan(d: Pick<AppData, "attempts" | "settings">): SectionPlan[] {
  const p = d.settings.profile ?? defaultProfile();
  return SKILLS.map(({ key }) => {
    const cur = currentBand(d, key).band;
    const gap = cur === null ? null : Math.max(0, targetFor(p, key) - cur);
    // No data yet counts as a medium gap, so every section appears in the plan.
    const w = gap === null ? 1 : gap >= 1.5 ? 3 : gap >= 0.5 ? 2 : 1;
    const s: { text: string; href: string }[] = [];
    if (key === "listening") {
      s.push({ text: `${w + 1} drill rounds`, href: "/listening/training" });
      if (w >= 2) s.push({ text: "1 full test", href: "/listening" });
    } else if (key === "reading") {
      s.push({ text: `${w} ${w === 1 ? "passage" : "passages"} or tests`, href: "/reading" });
    } else if (key === "writing") {
      s.push({ text: `${Math.min(w, 2)} ${w === 1 ? "essay" : "essays"} (Task 1 or 2)`, href: "/writing" });
    } else {
      s.push({ text: `${w + 1} recorded answers`, href: "/speaking" });
    }
    return { skill: key, gap, sessions: s };
  });
}

export interface WeakSpot { tag: string; wrong: number; total: number; kind: PracticeResult["kind"] }

/** Drill and level-check topics ranked by how often you got them wrong in the last 30 days. */
export function weakSpots(practice: PracticeResult[], now = new Date()): WeakSpot[] {
  const since = new Date(now.getTime() - 30 * 86_400_000).toISOString();
  const map = new Map<string, WeakSpot>();
  for (const r of practice) {
    if (r.at < since) continue;
    for (const i of r.items) {
      const key = `${r.kind}:${i.tag}`;
      const w = map.get(key) ?? { tag: i.tag, wrong: 0, total: 0, kind: r.kind };
      w.total++;
      if (!i.ok) w.wrong++;
      map.set(key, w);
    }
  }
  return [...map.values()].filter((w) => w.wrong > 0).sort((a, b) => b.wrong / b.total - a.wrong / a.total || b.wrong - a.wrong);
}
