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
