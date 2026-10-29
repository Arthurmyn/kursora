import planWords from "@/data/plan-words.json";
import type { AppData, VocabItem, VocabType } from "./types";

/**
 * The built-in 30-day study plan, built from IELTS_B2_C1_Vocabulary_1500_Enriched.csv by
 * scripts/build-plan.py: 1500 entries, 50 a day, in file order. Only fields present in the file
 * are filled: no level, IPA or part of speech is invented.
 *
 * Version 2 replaces the earlier 7-day plan (v1).
 */
export const PLAN_VERSION = 2;
export const PLAN_DAYS = 30;
const PLAN_PREFIX = "b2c1-";

type Row = {
  term: string; translation: string; example: string; exampleTranslation: string; synonyms: string[];
  topic: string; type: VocabType; core: boolean; day: number; source: string;
};

export const PLAN_ITEMS: VocabItem[] = (planWords as Row[]).map((w, i) => ({
  id: `${PLAN_PREFIX}${String(i + 1).padStart(4, "0")}`,
  term: w.term,
  translation: w.translation,
  ipa: "",
  pos: "",
  level: "",
  topic: w.topic,
  type: w.type,
  definition: "",
  example: w.example,
  exampleTranslation: w.exampleTranslation,
  collocations: [],
  synonyms: w.synonyms,
  antonyms: [],
  notes: "",
  source: w.source,
  day: w.day,
  core: w.core || undefined,
  origin: "plan" as const,
  favorite: false,
  createdAt: "2026-01-01T00:00:00.000Z",
}));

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

/**
 * Adds the plan words that are missing. With dropPristine, built-in material you never touched
 * (samples and the old 7-day plan) is removed; anything you studied, wrote about or favourited stays.
 */
export function withPlan(d: AppData, opts: { dropPristine: boolean }): AppData {
  const have = new Set(d.items.map((i) => i.id));
  const add = PLAN_ITEMS.filter((i) => !have.has(i.id));
  const touched = new Set([...Object.keys(d.progress), ...d.sentences.map((s) => s.itemId)]);
  const oldPlan = (i: VocabItem) => i.origin === "plan" && !i.id.startsWith(PLAN_PREFIX);
  const pristine = (i: VocabItem) => (i.origin === "sample" || oldPlan(i)) && !touched.has(i.id) && !i.favorite;
  const kept = (opts.dropPristine ? d.items.filter((i) => !pristine(i)) : d.items)
    // Old plan words you kept no longer belong to a plan day.
    .map((i) => (oldPlan(i) && i.day ? { ...i, day: undefined } : i));
  return { ...d, items: [...add, ...kept], meta: { ...d.meta, seeded: true, plan: PLAN_VERSION } };
}
