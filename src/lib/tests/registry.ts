import reading1 from "@/data/tests/reading-full-1.json";
import type { Section, TestDef } from "./types";

/** Tests that ship with the app. Add a test by converting its HTML (scripts/build-reading-test.py). */
export const TESTS: Record<Section, TestDef[]> = {
  reading: [reading1 as unknown as TestDef],
  listening: [],
  writing: [],
  speaking: [],
};

export const SECTION_INFO: Record<Section, { label: string; blurb: string; empty: string }> = {
  reading: {
    label: "Reading",
    blurb: "Computer-delivered layout: passage on the left, questions on the right, 60 minutes.",
    empty: "No reading tests yet.",
  },
  listening: {
    label: "Listening",
    blurb: "Four recordings, 40 questions, about 30 minutes plus transfer time.",
    empty: "No listening tests have been added yet. Listening tests also need their audio files.",
  },
  writing: {
    label: "Writing",
    blurb: "Task 1 and Task 2 with a timer and a live word count.",
    empty: "No writing tests have been added yet.",
  },
  speaking: {
    label: "Speaking",
    blurb: "Speaking is an interview with an examiner, so there is no on-screen test to score.",
    empty: "No speaking practice has been added yet.",
  },
};

export function findTest(section: Section, id: string | null): TestDef | undefined {
  return TESTS[section].find((t) => t.id === id);
}
