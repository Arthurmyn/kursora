import reading1 from "@/data/tests/reading-full-1.json";
import embedded from "@/data/tests/embedded.json";
import writing from "@/data/writing.json";
import { isEmbedded, isWriting, type EmbeddedTest, type Section, type TestDef, type WritingTest } from "./types";

const emb = (embedded as Omit<EmbeddedTest, "kind">[]).map((t) => ({ ...t, kind: "embed" as const })) as EmbeddedTest[];
const by = (s: EmbeddedTest["section"]) => emb.filter((t) => t.section === s);

/** Native tests are scored by Kursora; embedded ones run exactly as their authors made them. */
export const TESTS: Record<Section, TestDef[]> = {
  reading: [reading1 as unknown as TestDef, ...by("reading")],
  listening: by("listening"),
  mock: by("mock"),
  writing: (writing as Omit<WritingTest, "kind" | "section">[]).map((w) => ({ ...w, kind: "writing" as const, section: "writing" as const })),
  speaking: [],
};

export const SECTION_INFO: Record<Section, { label: string; blurb: string; empty: string }> = {
  reading: {
    label: "Reading",
    blurb: "Full 60-minute tests and single passages, in the computer-delivered layout.",
    empty: "No reading tests yet.",
  },
  listening: {
    label: "Listening",
    blurb: "Full listening tests with their audio. Use headphones and a quiet room.",
    empty: "No listening tests have been added yet.",
  },
  mock: {
    label: "Full Mock Test",
    blurb: "Listening, Reading and Writing in one sitting, like exam day.",
    empty: "No full mock tests have been added yet.",
  },
  writing: {
    label: "Writing",
    blurb: "Task 1 and Task 2 with a timer and a live word count.",
    empty: "No writing tasks have been added yet.",
  },
  speaking: {
    label: "Speaking",
    blurb: "Questions, a recorder and playback for Parts 1, 2 and 3.",
    empty: "No speaking questions have been added yet.",
  },
};

export function findTest(section: Section, id: string | null): TestDef | undefined {
  return TESTS[section].find((t) => t.id === id);
}

export function findAnyTest(id: string | null): TestDef | undefined {
  for (const list of Object.values(TESTS)) {
    const t = list.find((x) => x.id === id);
    if (t) return t;
  }
}

/** A short description of what the test contains. */
export function describeTest(t: TestDef): string {
  if (isEmbedded(t)) return t.description;
  if (isWriting(t)) {
    const topic = t.task2.prompt.find((p) => p.length > 30 && !p.startsWith("Write about")) ?? "";
    return `Task 1: ${t.task1.prompt[0] ?? ""} Task 2: ${topic}`.trim();
  }
  return t.description ?? t.subtitle;
}
