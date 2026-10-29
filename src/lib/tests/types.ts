export type Section = "listening" | "reading" | "writing" | "speaking";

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
  source: string;
  minutes: number;
  total: number;
  parts: ReadingPart[];
  /** A string, or a list of accepted alternatives. */
  answers: Record<string, string | string[]>;
}

export type TestDef = ReadingTest;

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
}
