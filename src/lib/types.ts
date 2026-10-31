export type VocabType = "word" | "collocation" | "idiom" | "phrasal-verb" | "expression";
export type Level = "B1" | "B2" | "C1" | "C2";
export type Status = "new" | "learning" | "review" | "mastered";
export type Rating = "again" | "hard" | "easy";
export type Origin = "sample" | "manual" | "pdf" | "csv" | "plan";
export type SentenceStatus = "confident" | "needs-improvement";
export type Direction = "en-ru" | "ru-en";
export type Theme = "system" | "light" | "dark";

/** Empty string means "not provided". Nothing is ever auto-filled. */
export interface VocabItem {
  id: string;
  term: string;
  translation: string;
  ipa: string;
  pos: string;
  level: Level | "";
  topic: string;
  type: VocabType;
  definition: string;
  example: string;
  exampleTranslation: string;
  collocations: string[];
  synonyms: string[];
  antonyms: string[];
  notes: string;
  source: string;
  sourcePage?: number;
  /** Study-plan day (1-based) when the entry belongs to the built-in plan. */
  day?: number;
  /** A main term, as opposed to a collocation pattern built around one. */
  core?: boolean;
  origin: Origin;
  favorite: boolean;
  createdAt: string;
}

export interface Progress {
  status: Status;
  learnedAt?: string;
  lastReviewed?: string;
  nextReview?: string;
  successes: number;
  failures: number;
  /** Consecutive failed reviews. */
  streakFails: number;
  /** Same-day repetitions already done before the word moves on to day-long intervals. */
  step?: number;
  /** Current interval in days. */
  interval: number;
  ease: number;
}

export interface Sentence {
  id: string;
  itemId: string;
  text: string;
  status: SentenceStatus;
  note: string;
  createdAt: string;
  updatedAt: string;
  resolved: boolean;
  resolvedAt?: string;
}

export type ActivityKind = "learned" | "review" | "sentence" | "session" | "import" | "test";

export interface Activity {
  id: string;
  at: string;
  day: string;
  kind: ActivityKind;
  itemId?: string;
  rating?: Rating;
  count?: number;
  detail?: string;
}

export type SkillKey = "listening" | "reading" | "writing" | "speaking";

/** The learner's goal and starting point. Part of Settings, so it syncs with them. */
export interface Profile {
  name: string;
  examType: "academic" | "general";
  /** YYYY-MM-DD, empty when not decided. */
  examDate: string;
  reason: string;
  /** Overall target band. */
  target: number;
  /** Optional per-section targets; the overall target is used where missing. */
  targets: Partial<Record<SkillKey, number>>;
  /** Bands entered by hand. A newer test result replaces them. */
  manual: Partial<Record<SkillKey, { band: number; at: string }>>;
  /** Result of the built-in level check. */
  level?: { at: string; band: number; cefr: string; correct: number; total: number };
}

/** One finished drill or level check, with every item so mistakes can be reviewed. */
export interface PracticeResult {
  id: string;
  at: string;
  kind: "drill" | "level";
  correct: number;
  total: number;
  items: { tag: string; prompt: string; user: string; key: string; ok: boolean }[];
}

export interface Settings {
  profile?: Profile;
  theme: Theme;
  dailyNewGoal: number;
  dailyReviewGoal: number;
  direction: Direction;
  showTranslation: boolean;
}

export interface Meta {
  seeded: boolean;
  version: number;
  /** Version of the built-in study plan already added to this browser. */
  plan?: number;
}

import type { TestAttempt } from "./tests/types";

export interface AppData {
  items: VocabItem[];
  progress: Record<string, Progress>;
  sentences: Sentence[];
  activity: Activity[];
  customTopics: string[];
  attempts: TestAttempt[];
  practice: PracticeResult[];
  settings: Settings;
  meta: Meta;
}
