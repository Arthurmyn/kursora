export type Section = "listening" | "reading" | "writing" | "speaking" | "mock";

export interface Para { letter?: string; text: string }
export interface Passage { title: string; sub: string; time: string; paras: Para[] }

/** Text supports **bold** and {{n}} blanks (an input for question n). \n\n makes a paragraph break. */
export type Block =
  | { type: "instructions"; title: string; text: string }
  | { type: "select"; items: { n: number; text: string }[]; options: string[] }
  | { type: "list"; title: string; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "summary"; heading?: string; text: string }
  | { type: "multi"; start: number; end: number; title: string; options: string[] };

export interface ReadingPart { range: [number, number]; passage: Passage; blocks: Block[] }

export interface ReadingTest {
  id: string;
  section: "reading";
  title: string;
  subtitle: string;
  description?: string;
  source: string;
  minutes: number;
  total: number;
  parts: ReadingPart[];
  /** A string, or a list of accepted alternatives. */
  answers: Record<string, string | string[]>;
}

/** A third-party test that runs unchanged in a sandboxed frame. */
export interface EmbeddedTest {
  kind: "embed";
  id: string;
  section: "reading" | "listening" | "mock";
  group: "full" | "passage";
  title: string;
  subtitle: string;
  /** What the test contains, taken from the test itself. */
  description: string;
  source: string;
  file: string;
  /** Too large for the repo: only available when running the app locally. */
  localOnly: boolean;
  sizeMB: number;
  /** The test shows its own password screen. */
  gated: boolean;
  total: number | null;
  minutes?: number;
}

export interface WritingTask { prompt: string[]; instruction?: string; image?: string | null; minWords: number; minutes: number }

export interface WritingTest {
  kind: "writing";
  id: string;
  section: "writing";
  title: string;
  source: string;
  task1: WritingTask;
  task2: WritingTask;
}

export type TestDef = ReadingTest | EmbeddedTest | WritingTest;
export const isEmbedded = (t: TestDef): t is EmbeddedTest => "kind" in t && t.kind === "embed";
export const isWriting = (t: TestDef): t is WritingTest => "kind" in t && t.kind === "writing";
export const isReading = (t: TestDef): t is ReadingTest => "parts" in t;

export interface ScorePart { correct: number; total: number; band: number | null }

export interface TestAttempt {
  id: string;
  section: Section;
  testId: string;
  testTitle: string;
  startedAt: string;
  finishedAt: string;
  /** Seconds actually used, capped at the time limit. */
  durationSec: number;
  limitSec: number;
  status: "completed" | "timed-out";
  correct: number;
  total: number;
  /** Approximate band from the standard Academic Reading conversion. */
  band: number | null;
  review: { n: number; user: string; key: string; ok: boolean }[];
  /** "embedded" results were entered or read from the test page, not scored by Kursora. */
  kind?: "native" | "embedded";
  note?: string;
  mock?: { listening: ScorePart | null; reading: ScorePart | null; writingBand: number | null };
  /** Writing: the text you wrote. */
  essays?: { task: 1 | 2; words: number; text: string }[];
}
