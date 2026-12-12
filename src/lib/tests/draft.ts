/** Unfinished-test draft, so an accidental refresh does not lose answers. Time keeps running (wall clock). */
export interface Hl { p: number; s: number; e: number }
export interface Note { id: string; quote: string; text: string }
export interface Draft {
  startedAt: number;
  answers: Record<number, string>;
  notes: Note[];
  highlights: Record<number, Hl[]>;
  part: number;
}

const key = (id: string) => `kursora:draft:${id}`;

export function readDraft(id: string): Draft | null {
  try {
    const raw = window.localStorage.getItem(key(id));
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    if (typeof d.startedAt !== "number" || typeof d.answers !== "object" || d.answers === null) return null;
    return {
      startedAt: d.startedAt,
      answers: d.answers as Record<number, string>,
      notes: Array.isArray(d.notes) ? d.notes : [],
      highlights: d.highlights && typeof d.highlights === "object" ? d.highlights : {},
      part: typeof d.part === "number" ? d.part : 0,
    };
  } catch {
    return null;
  }
}

export function writeDraft(id: string, d: Draft) {
  try {
    window.localStorage.setItem(key(id), JSON.stringify(d));
  } catch {
    /* drafts are best-effort */
  }
}

export function clearDraft(id: string) {
  try {
    window.localStorage.removeItem(key(id));
  } catch {
    /* ignore */
  }
}

export function mergeHl(list: Hl[]): Hl[] {
  const sorted = [...list].filter((h) => h.e > h.s).sort((a, b) => a.p - b.p || a.s - b.s);
  const out: Hl[] = [];
  for (const h of sorted) {
    const last = out[out.length - 1];
    if (last && last.p === h.p && h.s <= last.e) last.e = Math.max(last.e, h.e);
    else out.push({ ...h });
  }
  return out;
}

export function subtractHl(list: Hl[], remove: Hl[]): Hl[] {
  let cur = list;
  for (const r of remove) {
    const next: Hl[] = [];
    for (const h of cur) {
      if (h.p !== r.p || r.e <= h.s || r.s >= h.e) {
        next.push(h);
        continue;
      }
      if (r.s > h.s) next.push({ p: h.p, s: h.s, e: r.s });
      if (r.e < h.e) next.push({ p: h.p, s: r.e, e: h.e });
    }
    cur = next;
  }
  return cur;
}

/** Generic JSON drafts (used by Writing). */
export function readRaw<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeRaw<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* best effort */
  }
}

export function clearRaw(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
