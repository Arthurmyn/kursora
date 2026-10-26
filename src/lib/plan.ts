import planWords from "@/data/plan-words.json";
import { guessType } from "./parse-entries";
import type { AppData, VocabItem } from "./types";

/**
 * The built-in 7-day study plan, generated from IELTS_45_day_vocabulary_plan.xlsx
 * by scripts/build-plan.py (440 unique words, split evenly across 7 days).
 * Only fields present in the spreadsheet are filled: no level, IPA or part of
 * speech is invented.
 */
export const PLAN_VERSION = 1;
export const PLAN_DAYS = 7;

type Row = { term: string; translation: string; example: string; topic: string; source: string; day: number };

export const PLAN_ITEMS: VocabItem[] = (planWords as Row[]).map((w, i) => ({
  id: `plan-${String(i + 1).padStart(3, "0")}`,
  term: w.term,
  translation: w.translation,
  ipa: "",
  pos: "",
  level: "",
  topic: w.topic,
  type: guessType(w.term),
  definition: "",
  example: w.example,
  exampleTranslation: "",
  collocations: [],
  synonyms: [],
  antonyms: [],
  notes: "",
  source: w.source ? `IELTS 45-day plan · ${w.source}` : "IELTS 45-day plan",
  day: w.day,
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

/** Adds the plan words that are missing. Pristine sample words are dropped (never ones you touched). */
export function withPlan(d: AppData, opts: { dropPristineSamples: boolean }): AppData {
  const have = new Set(d.items.map((i) => i.id));
  const add = PLAN_ITEMS.filter((i) => !have.has(i.id));
  const touched = new Set([...Object.keys(d.progress), ...d.sentences.map((s) => s.itemId)]);
  const kept = opts.dropPristineSamples
    ? d.items.filter((i) => !(i.origin === "sample" && !touched.has(i.id) && !i.favorite))
    : d.items;
  return { ...d, items: [...add, ...kept], meta: { ...d.meta, seeded: true, plan: PLAN_VERSION } };
}
