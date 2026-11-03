import { uid } from "./cn";
import { dayKey } from "./dates";
import { normalizeTerm } from "./highlight";
import type { VocabItem } from "./types";

export interface QuickLine {
  term: string;
  translation: string;
  example: string;
}

/** Separators tried in order. The first one found on the line splits term from translation. */
const SEPARATORS = ["\t", " — ", " – ", " - ", " = ", " : ", ": ", " | "];

/**
 * One entry per line: `term - перевод` or `term - перевод | example sentence`.
 * Lines without a recognisable separator are returned as `bad` so the user can fix them.
 */
export function parseQuickLines(text: string): { lines: QuickLine[]; bad: string[] } {
  const lines: QuickLine[] = [];
  const bad: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let example = "";
    let main = line;
    const bar = line.indexOf("|");
    if (bar > 0) {
      main = line.slice(0, bar).trim();
      example = line.slice(bar + 1).trim();
    }
    const sep = SEPARATORS.find((s) => main.includes(s));
    const at = sep ? main.indexOf(sep) : -1;
    const term = at > 0 ? main.slice(0, at).trim() : "";
    const translation = at > 0 ? main.slice(at + sep!.length).trim() : "";
    if (!term || !translation) bad.push(line);
    else lines.push({ term, translation, example });
  }
  return { lines, bad };
}

/** Builds library entries for today's batch, skipping words already in the library or repeated in the batch. */
export function buildDailyItems(
  lines: QuickLine[], existing: Pick<VocabItem, "term">[], topic: string, now = new Date(),
): { items: VocabItem[]; duplicates: number } {
  const seen = new Set(existing.map((i) => normalizeTerm(i.term)));
  const items: VocabItem[] = [];
  let duplicates = 0;
  for (const l of lines) {
    const key = normalizeTerm(l.term);
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    items.push({
      id: uid(), term: l.term, translation: l.translation, ipa: "", pos: "", level: "", topic: topic.trim() || "My words",
      type: l.term.trim().includes(" ") ? "expression" : "word", definition: "", example: l.example, exampleTranslation: "",
      collocations: [], synonyms: [], antonyms: [], notes: "", source: `Added ${dayKey(now)}`,
      origin: "manual", favorite: false, createdAt: now.toISOString(),
    });
  }
  return { items, duplicates };
}

export const TEST_TOPIC = "From tests";

/** Cleans a selection from a test page into a library term: no edge punctuation, one line, a word or short phrase. */
export function cleanSelection(raw: string): string {
  return raw.replace(/\s+/g, " ").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").trim();
}

/** The sentence around a selection, used as the word's example. */
export function sentenceAround(block: string, term: string): string {
  const flat = block.replace(/\s+/g, " ").trim();
  const hit = flat.split(/(?<=[.!?])\s+/).find((s) => s.toLowerCase().includes(term.toLowerCase()));
  return (hit ?? "").slice(0, 260);
}

/** A library entry for a word picked in a test, to translate and learn later. */
export function itemFromTest(
  existing: Pick<VocabItem, "term">[], selection: string, context: string, source: string, now = new Date(),
): { item: VocabItem } | { error: "empty" | "long" | "duplicate"; term: string } {
  const term = cleanSelection(selection);
  if (term.length < 2) return { error: "empty", term };
  if (term.split(" ").length > 6 || term.length > 60) return { error: "long", term };
  if (existing.some((i) => normalizeTerm(i.term) === normalizeTerm(term))) return { error: "duplicate", term };
  return {
    item: {
      id: uid(), term, translation: "", ipa: "", pos: "", level: "", topic: TEST_TOPIC,
      type: term.includes(" ") ? "expression" : "word", definition: "", example: sentenceAround(context, term), exampleTranslation: "",
      collocations: [], synonyms: [], antonyms: [], notes: "", source,
      origin: "manual", favorite: false, createdAt: now.toISOString(),
    },
  };
}
