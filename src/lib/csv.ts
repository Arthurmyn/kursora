import Papa from "papaparse";
import { uid } from "./cn";
import { LEVELS, TYPES } from "./constants";
import type { Level, VocabItem, VocabType } from "./types";

export const CSV_COLUMNS = [
  "term", "translation", "ipa", "pos", "level", "topic", "type", "definition", "example",
  "example_translation", "collocations", "synonyms", "antonyms", "notes", "source", "page", "day",
] as const;

const join = (a: string[]) => a.join("; ");

export function itemsToCsv(items: VocabItem[]): string {
  const rows = items.map((i) => [
    i.term, i.translation, i.ipa, i.pos, i.level, i.topic, i.type, i.definition, i.example,
    i.exampleTranslation, join(i.collocations), join(i.synonyms), join(i.antonyms), i.notes, i.source,
    i.sourcePage ?? "", i.day ?? "",
  ]);
  // Leading BOM so Excel opens Cyrillic text correctly.
  return "﻿" + Papa.unparse({ fields: [...CSV_COLUMNS], data: rows });
}

export function csvTemplate(): string {
  return "﻿" + Papa.unparse({
    fields: [...CSV_COLUMNS],
    data: [[
      "mitigate", "смягчать", "/ˈmɪtɪɡeɪt/", "verb", "C1", "Environment", "word",
      "to make something less severe", "Trees help mitigate the effects of heat.", "",
      "mitigate the effects of; mitigate risk", "alleviate; reduce", "aggravate", "", "my-list.pdf", "3", "",
    ]],
  });
}

const ALIASES: Record<string, string[]> = {
  term: ["term", "english", "word", "en", "expression", "phrase"],
  translation: ["translation", "russian", "ru", "перевод", "meaning"],
  ipa: ["ipa", "pronunciation", "transcription"],
  pos: ["pos", "part_of_speech", "part of speech"],
  level: ["level", "cefr", "difficulty"],
  topic: ["topic", "category", "theme"],
  type: ["type", "kind"],
  definition: ["definition", "def"],
  example: ["example", "example_sentence", "sentence"],
  example_translation: ["example_translation", "example translation", "example_ru"],
  collocations: ["collocations", "collocation"],
  synonyms: ["synonyms", "synonym"],
  antonyms: ["antonyms", "antonym"],
  notes: ["notes", "note", "comment"],
  source: ["source", "file", "document"],
  page: ["page", "page_number"],
};

const list = (v: string) => v.split(/[;|\n]/).map((s) => s.trim()).filter(Boolean);

function guessType(v: string): VocabType | undefined {
  const n = v.trim().toLowerCase().replace(/[\s_]+/g, "-");
  return TYPES.find((t) => t.value === n || t.label.toLowerCase().replace(/\s+/g, "-") === n)?.value;
}

export interface CsvParseResult {
  items: Partial<VocabItem>[];
  skipped: number;
  columns: string[];
  error?: string;
}

export function parseCsv(text: string, fileName: string): CsvParseResult {
  const res = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  const fields = res.meta.fields ?? [];
  const col = (key: string) => fields.find((f) => ALIASES[key].includes(f));
  const map = Object.fromEntries(Object.keys(ALIASES).map((k) => [k, col(k)]));
  if (!map.term) {
    return { items: [], skipped: 0, columns: fields, error: "No term column found. The first row must contain headers such as term, translation, example." };
  }
  const items: Partial<VocabItem>[] = [];
  let skipped = 0;
  for (const row of res.data) {
    const get = (k: string) => (map[k] ? (row[map[k]!] ?? "").trim() : "");
    const term = get("term");
    if (!term) {
      skipped++;
      continue;
    }
    const level = get("level").toUpperCase() as Level;
    const page = parseInt(get("page"), 10);
    items.push({
      id: uid(),
      term,
      translation: get("translation"),
      ipa: get("ipa"),
      pos: get("pos"),
      level: LEVELS.includes(level) ? level : "",
      topic: get("topic"),
      type: guessType(get("type")),
      definition: get("definition"),
      example: get("example"),
      exampleTranslation: get("example_translation"),
      collocations: list(get("collocations")),
      synonyms: list(get("synonyms")),
      antonyms: list(get("antonyms")),
      notes: get("notes"),
      source: get("source") || fileName,
      sourcePage: Number.isFinite(page) && page > 0 ? page : undefined,
    });
  }
  return { items, skipped, columns: fields };
}

export function downloadText(filename: string, text: string, mime = "text/plain") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
