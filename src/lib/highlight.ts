/** Best-effort match of the target term (and simple inflections) inside a sentence. */
export function splitHighlight(text: string, term: string): { text: string; hit: boolean }[] {
  const tokens = term.toLowerCase().split(/[^\p{L}\p{N}'-]+/u).filter(Boolean);
  if (!text || !tokens.length) return [{ text, hit: false }];
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = tokens.map((t) => {
    const stem = t.length >= 5 ? t.replace(/(ing|ed|es|e|y|s)$/, "") : t;
    return `${esc(stem)}[\\p{L}'-]*`;
  });
  let re: RegExp;
  try {
    re = new RegExp(`(?<![\\p{L}])(${parts.join("[^\\p{L}\\p{N}]+")})`, "giu");
  } catch {
    return [{ text, hit: false }];
  }
  const out: { text: string; hit: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index === undefined) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index), hit: false });
    out.push({ text: m[0], hit: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false });
  return out.length ? out : [{ text, hit: false }];
}

export function containsTerm(text: string, term: string): boolean {
  return splitHighlight(text, term).some((p) => p.hit);
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export const normalizeTerm = (t: string) => t.trim().toLowerCase().replace(/\s+/g, " ");
