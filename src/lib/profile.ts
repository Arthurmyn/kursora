import { dayKey } from "./dates";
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

export interface PlanTask { skill: SkillKey; label: string; href: string; done: boolean }
export interface PlanDay { date: string; weekday: string; tasks: PlanTask[]; today: boolean; past: boolean }

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PAIRS: Record<"ls" | "rw", SkillKey[]> = { ls: ["listening", "speaking"], rw: ["reading", "writing"] };
// Monday to Sunday. Listening always goes with Speaking, Reading always with Writing, so every day has a task.
const WEEK: ("ls" | "rw")[] = ["ls", "rw", "ls", "rw", "ls", "rw", "ls"];
const HREF: Record<SkillKey, string> = { listening: "/app/listening", reading: "/app/reading", writing: "/app/writing", speaking: "/app/speaking" };

/** Skills a finished attempt counts for: a full mock covers Listening and Reading. */
const covers = (section: string): SkillKey[] => (section === "mock" ? ["listening", "reading"] : section === "listening" || section === "reading" || section === "writing" ? [section] : []);

/**
 * This week, Monday first. A task is done only when the work is recorded: a finished test for Listening,
 * Reading and Writing, a saved recording for Speaking. Nothing can be ticked by hand.
 */
export function weekPlan(d: Pick<AppData, "attempts" | "activity">, now = new Date()): PlanDay[] {
  const done = new Set<string>();
  for (const a of d.attempts) for (const k of covers(a.section)) done.add(`${dayKey(a.finishedAt)}:${k}`);
  for (const a of d.activity) if (a.kind === "session" && a.detail === "speaking") done.add(`${a.day}:speaking`);
  const todayKey = dayKey(now);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return WEEK.map((pair, i) => {
    const date = dayKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
    return {
      date,
      weekday: WEEKDAYS[i],
      today: date === todayKey,
      past: date < todayKey,
      tasks: PAIRS[pair].map((skill) => ({ skill, label: SKILLS.find((s) => s.key === skill)!.label, href: HREF[skill], done: done.has(`${date}:${skill}`) })),
    };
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
