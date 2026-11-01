import type { VocabItem } from "./types";
import { getClient } from "./cloud/client";

/** What is kept with a recording after it was transcribed. */
export interface Transcript {
  text: string;
  at: string;
  words: number;
  /** Words per minute while speaking (from the first to the last word). */
  wpm: number;
  /** "um", "uh", "er" and phrases such as "you know". */
  fillers: number;
  /** Silences of one second or more between words. */
  pauses: number;
  longestPause: number;
  /** Content words used three or more times. */
  repeats: [string, number][];
}

interface Reply { text: string; duration: number; words: { w: string; s: number; e: number }[] }

const FILLER_WORDS = new Set(["um", "umm", "uh", "uhh", "er", "erm", "ah", "hmm", "mm", "mmm"]);
const FILLER_PHRASES = /\b(you know|i mean|kind of|sort of)\b/gi;
const STOP = new Set("that this with have from they them their there about would could should which what when where because very also just like more some than then into only other your been being were will".split(" "));

const clean = (w: string) => w.toLowerCase().replace(/[^a-z']/g, "");

export function analyse(reply: Reply, now = new Date()): Transcript {
  const words = reply.words.map((x) => ({ ...x, w: clean(x.w) })).filter((x) => x.w);
  const count = words.length || reply.text.split(/\s+/).filter(Boolean).length;
  const span = words.length > 1 ? words[words.length - 1].e - words[0].s : reply.duration;
  const wpm = span > 1 ? Math.round((count / span) * 60) : 0;

  let pauses = 0;
  let longest = 0;
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].s - words[i - 1].e;
    if (gap >= 1) pauses++;
    if (gap > longest) longest = gap;
  }

  const fillers = words.filter((x) => FILLER_WORDS.has(x.w)).length + (reply.text.match(FILLER_PHRASES)?.length ?? 0);

  const freq = new Map<string, number>();
  for (const x of words) if (x.w.length >= 4 && !STOP.has(x.w) && !FILLER_WORDS.has(x.w)) freq.set(x.w, (freq.get(x.w) ?? 0) + 1);
  const repeats = [...freq].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return { text: reply.text, at: now.toISOString(), words: count, wpm, fillers, pauses, longestPause: Math.round(longest * 10) / 10, repeats };
}

/** Sends the audio to the transcribe Edge Function (Groq Whisper) and returns the text with speaking stats. */
export async function transcribe(blob: Blob): Promise<Transcript> {
  const db = getClient();
  if (!db) throw new Error("Cloud backup is not configured.");
  const { data: session } = await db.auth.getSession();
  if (!session.session) throw new Error("Sign in under Cloud backup first.");

  const mime = blob.type || "audio/webm";
  const { data, error } = await db.functions.invoke("transcribe", { body: blob, headers: { "x-audio-type": mime, "content-type": mime } });
  if (error) {
    // The function answers errors as JSON; supabase-js keeps the response on the error context.
    const res = (error as { context?: Response }).context;
    const detail = res ? await res.json().catch(() => null) : null;
    throw new Error((detail as { error?: string } | null)?.error ?? error.message);
  }
  return analyse(data as Reply);
}

/** Terms from your library that appear in the transcript. */
export function usedTerms(text: string, items: VocabItem[]): string[] {
  const hay = ` ${text.toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ")} `;
  const found = new Set<string>();
  for (const i of items) {
    const t = i.term.toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
    if (t.length >= 3 && hay.includes(` ${t} `)) found.add(i.term);
  }
  return [...found].slice(0, 12);
}
