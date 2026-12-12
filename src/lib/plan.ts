import type { AppData } from "./types";

/**
 * The built-in 30-day study plan, built from IELTS_B2_C1_Vocabulary_1500_Enriched.csv by
 * scripts/build-plan.py: 1500 entries, 50 a day, in file order. Only fields present in the file
 * are filled: no level, IPA or part of speech is invented.
 *
 * Version 2 replaces the earlier 7-day plan (v1).
 *
 * The word list itself (src/data/plan-words.json, about 1 MB) is not bundled: nothing in the app
 * adds it any more, and words come from the user. Plan days are read from the items' "day" field.
 */
export const PLAN_VERSION = 2;
export const PLAN_DAYS = 30;

export interface PlanDay {
  day: number;
  total: number;
  started: number;
  topics: string[];
}

export function planDays(d: Pick<AppData, "items" | "progress">): PlanDay[] {
  const map = new Map<number, { total: number; started: number; topics: Map<string, number> }>();
  for (const i of d.items) {
    if (!i.day) continue;
    const row = map.get(i.day) ?? { total: 0, started: 0, topics: new Map() };
    row.total++;
    if ((d.progress[i.id]?.status ?? "new") !== "new") row.started++;
    row.topics.set(i.topic, (row.topics.get(i.topic) ?? 0) + 1);
    map.set(i.day, row);
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([day, r]) => ({
      day,
      total: r.total,
      started: r.started,
      topics: [...r.topics.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t),
    }));
}

/** First day that still has words you have not started. */
export function currentPlanDay(days: PlanDay[]): PlanDay | undefined {
  return days.find((d) => d.started < d.total);
}
