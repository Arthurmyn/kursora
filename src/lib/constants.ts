import type { Level, SentenceStatus, Status, VocabType } from "./types";

export const BUILT_IN_TOPICS = [
  "Technology",
  "Education",
  "Society",
  "Environment",
  "Health",
  "Business",
  "Psychology",
  "Science",
  "Culture",
  "General",
] as const;

export const LEVELS: Level[] = ["B1", "B2", "C1", "C2"];

export const TYPES: { value: VocabType; label: string }[] = [
  { value: "word", label: "Word" },
  { value: "collocation", label: "Collocation" },
  { value: "idiom", label: "Idiom" },
  { value: "phrasal-verb", label: "Phrasal verb" },
  { value: "expression", label: "Expression" },
];

export const TYPE_LABEL: Record<VocabType, string> = Object.fromEntries(
  TYPES.map((t) => [t.value, t.label]),
) as Record<VocabType, string>;

export const STATUSES: { value: Status; label: string }[] = [
  { value: "new", label: "New" },
  { value: "learning", label: "Learning" },
  { value: "review", label: "Review" },
  { value: "mastered", label: "Mastered" },
];

export const STATUS_LABEL: Record<Status, string> = Object.fromEntries(
  STATUSES.map((s) => [s.value, s.label]),
) as Record<Status, string>;

export const SENTENCE_STATUS_LABEL: Record<SentenceStatus, string> = {
  confident: "Confident",
  "needs-improvement": "Needs improvement",
};

export const POS_OPTIONS = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "phrase",
  "phrasal verb",
  "idiom",
  "preposition",
  "conjunction",
];

/** Scheduling constants, shown to the user on the Settings page. */
export const SRS = {
  againMinutes: 10,
  startEase: 2.5,
  minEase: 1.3,
  firstEasyDays: 3,
  masteredDays: 21,
  masteredSuccesses: 4,
  lapsesToLearning: 2,
  /** Same-day repetitions after first learning: hours until the 1st, then the 2nd review. */
  stepHours: [3, 4],
};
