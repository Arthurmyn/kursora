import { uid } from "./cn";
import { LEVELS } from "./constants";
import type { Level, VocabItem, VocabType } from "./types";
import type { PdfLine } from "./pdf";

/** A candidate entry the user reviews before it is imported. */
export interface Draft {
  key: string;
  include: boolean;
  term: string;
  translation: string;
  ipa: string;
  pos: string;
  level: Level | "";
  topic: string;
  type: VocabType;
  example: string;
  exampleTranslation: string;
  definition: string;
  collocations: string[];
  synonyms: string[];
  antonyms: string[];
  notes: string;
  page?: number;
  /** Fields whose value came straight from the file. */
  extracted: string[];
  /** Fields the user typed or changed during review. */
  edited: string[];
}

export const FIELD_LABEL: Record<string, string> = {
  term: "term", translation: "translation", ipa: "IPA", pos: "part of speech", level: "level",
  example: "example", exampleTranslation: "example translation", definition: "definition",
  topic: "topic", type: "type",
};

const CYR = /[Ѐ-ӿ]/;
const LAT = /[A-Za-z]/;
const POS_RE = /\(\s*(n|v|adj|adv|prep|conj|noun|verb|adjective|adverb|phr\.? ?v|phrasal verb|idiom)\.?\s*\)|\b(n|v|adj|adv|prep)\.(?=\s|$)/i;
const POS_NAMES: Record<string, string> = {
  n: "noun", noun: "noun", v: "verb", verb: "verb", adj: "adjective", adjective: "adjective",
  adv: "adverb", adverb: "adverb", prep: "preposition", conj: "conjunction", idiom: "idiom",
  "phrasal verb": "phrasal verb", "phr v": "phrasal verb", "phr. v": "phrasal verb", "phr.v": "phrasal verb",
};
const IPA_RE = /\/[^/\s][^/]{1,40}\/|\[[^\]\s][^\]]{1,40}\]/;
const LEVEL_RE = /\b(B1|B2|C1|C2)\b/;
const PARTICLES = new Set(["up", "out", "off", "in", "on", "down", "away", "over", "back", "into", "with", "about", "through", "around", "for", "to", "after"]);

export function guessType(term: string): VocabType {
  const words = term.trim().split(/\s+/);
  if (words.length === 1) return "word";
  const last = words[words.length - 1].toLowerCase();
  if (words.length <= 4 && PARTICLES.has(last) && /^[a-z]/.test(words[0])) return "phrasal-verb";
  if (/^(it is|this is|there is|a growing|on the|in )/i.test(term) && words.length >= 4) return "expression";
  return "collocation";
}

export function blankDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    key: uid(), include: true, term: "", translation: "", ipa: "", pos: "", level: "", topic: "", type: "word",
    example: "", exampleTranslation: "", definition: "", collocations: [], synonyms: [], antonyms: [], notes: "",
    extracted: [], edited: [], ...overrides,
  };
}

const stripBullet = (s: string) => s.replace(/^\s*(?:\d{1,3}[.)]\s+|[•·▪■●○◦▸►]\s*|[-–—]\s+)/, "").trim();
const tidy = (s: string) => s.replace(/\t+/g, " ").replace(/\s{2,}/g, " ").replace(/^[\s\-–—:|=,;]+|[\s\-–—:|=,;]+$/g, "").trim();

function parseLeft(left: string) {
  let s = left.replace(/\t+/g, " ");
  let ipa = "";
  let pos = "";
  let level = "";
  const ipaM = s.match(IPA_RE);
  if (ipaM) { ipa = ipaM[0]; s = s.replace(ipaM[0], " "); }
  const posM = s.match(POS_RE);
  if (posM) {
    pos = POS_NAMES[(posM[1] ?? posM[2]).toLowerCase().replace(/\s+/g, " ")] ?? "";
    s = s.replace(posM[0], " ");
  }
  const lvM = s.match(LEVEL_RE);
  if (lvM) { level = lvM[1]; s = s.replace(lvM[0], " "); }
  return { term: tidy(s), ipa, pos, level };
}

function sentenceLike(s: string) {
  const words = s.trim().split(/\s+/).length;
  return LAT.test(s) && !CYR.test(s) && (words >= 5 || /[.!?]["”']?$/.test(s.trim())) && words >= 3;
}

export function parseLines(lines: PdfLine[]): { drafts: Draft[]; unparsed: number } {
  const drafts: Draft[] = [];
  let unparsed = 0;
  let last: Draft | null = null;

  for (const { page, text } of lines) {
    const line = stripBullet(text);
    if (!line) continue;
    const hasCyr = CYR.test(line);
    const hasLat = LAT.test(line);

    if (hasCyr && hasLat) {
      const ci = line.search(CYR);
      const li = line.search(LAT);
      let leftRaw: string;
      let rightRaw: string;
      if (ci > li) {
        leftRaw = line.slice(0, ci);
        rightRaw = line.slice(ci);
      } else {
        // Russian first, English after: "смягчать — mitigate"
        const m = line.slice(li).search(CYR);
        leftRaw = m === -1 ? line.slice(li) : line.slice(li, li + m);
        rightRaw = line.slice(0, li);
        if (m !== -1) rightRaw += " " + line.slice(li + m);
      }
      const left = parseLeft(leftRaw);
      // A Latin tail after the translation is treated as an example sentence.
      let translation = rightRaw;
      let example = "";
      const tail = rightRaw.match(/\s([A-Z][A-Za-z'’,;:\- ]{12,}[.!?]?)$/);
      if (tail && sentenceLike(tail[1])) {
        example = tail[1].trim();
        translation = rightRaw.slice(0, rightRaw.length - tail[0].length);
      }
      translation = tidy(translation);
      if (!left.term || left.term.length > 70 || CYR.test(left.term) || !translation) {
        unparsed++;
        continue;
      }
      const extracted = ["term", "translation"];
      if (left.ipa) extracted.push("ipa");
      if (left.pos) extracted.push("pos");
      if (left.level) extracted.push("level");
      if (example) extracted.push("example");
      const wordsCount = left.term.split(/\s+/).length;
      last = blankDraft({
        term: left.term, translation, ipa: left.ipa, pos: left.pos,
        level: LEVELS.includes(left.level as Level) ? (left.level as Level) : "",
        type: guessType(left.term), example, page, extracted,
        // Very long "terms" are probably prose, not vocabulary: deselect by default.
        include: wordsCount <= 6,
      });
      drafts.push(last);
    } else if (!hasCyr && last && !last.example && sentenceLike(line)) {
      last.example = line;
      last.extracted.push("example");
    } else if (hasCyr && !hasLat && last) {
      if (last.example && !last.exampleTranslation) {
        last.exampleTranslation = tidy(line);
        last.extracted.push("exampleTranslation");
      } else if (!last.translation) {
        last.translation = tidy(line);
        last.extracted.push("translation");
      } else unparsed++;
    } else unparsed++;
  }
  return { drafts, unparsed };
}

export function csvToDrafts(rows: Partial<VocabItem>[]): Draft[] {
  return rows.map((r) => {
    const extracted: string[] = [];
    const has = (k: string, v: unknown) => {
      if (Array.isArray(v) ? v.length : v) extracted.push(k);
    };
    has("term", r.term); has("translation", r.translation); has("ipa", r.ipa); has("pos", r.pos); has("level", r.level);
    has("topic", r.topic); has("type", r.type); has("example", r.example); has("exampleTranslation", r.exampleTranslation);
    has("definition", r.definition);
    return blankDraft({
      term: r.term ?? "", translation: r.translation ?? "", ipa: r.ipa ?? "", pos: r.pos ?? "",
      level: r.level ?? "", topic: r.topic ?? "", type: r.type ?? guessType(r.term ?? ""),
      example: r.example ?? "", exampleTranslation: r.exampleTranslation ?? "", definition: r.definition ?? "",
      collocations: r.collocations ?? [], synonyms: r.synonyms ?? [], antonyms: r.antonyms ?? [], notes: r.notes ?? "",
      page: r.sourcePage, extracted,
    });
  });
}
