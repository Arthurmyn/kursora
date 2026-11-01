// Supabase Edge Function (Deno). Deploy with: supabase functions deploy transcribe
//
// Speech to text for Speaking recordings. The browser posts the raw audio; this function checks the caller
// is a signed-in user, forwards the audio to Groq's hosted Whisper (free tier, no card) and returns the text
// with word timings. The Groq key lives only in the function's secrets: GROQ_API_KEY.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const GROQ_KEY = env("GROQ_API_KEY");
const MODEL = "whisper-large-v3-turbo";
/** Groq's free tier accepts files up to 25 MB; a speaking answer is far smaller. */
const MAX_BYTES = 20 * 1024 * 1024;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type, x-audio-type, x-prompt",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });

const extFor = (mime: string) => (mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "webm");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!GROQ_KEY) return json({ error: "Transcription is not set up yet (missing GROQ_API_KEY)." }, 503);

  // Only signed-in users: the anon key alone is not enough.
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth?.user) return json({ error: "Sign in under Cloud backup first." }, 401);

  const audio = await req.arrayBuffer();
  if (audio.byteLength === 0) return json({ error: "Empty recording." }, 400);
  if (audio.byteLength > MAX_BYTES) return json({ error: "The recording is too large to transcribe." }, 413);

  const mime = (req.headers.get("x-audio-type") ?? req.headers.get("content-type") ?? "audio/webm").split(";")[0];
  const form = new FormData();
  form.append("file", new Blob([audio], { type: mime }), `speech.${extFor(mime)}`);
  form.append("model", MODEL);
  form.append("language", "en");
  form.append("response_format", "verbose_json");
  form.append("temperature", "0");
  form.append("timestamp_granularities[]", "word");
  // An example with fillers makes Whisper keep "um" and "uh" instead of tidying them away.
  form.append("prompt", "Umm, let me think, like, hmm... Okay, so, I think, you know, it's, uh, quite important.");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { authorization: `Bearer ${GROQ_KEY}` },
    body: form,
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error("groq failed", res.status, detail.slice(0, 300));
    return json({ error: res.status === 429 ? "The free transcription limit was reached. Try again in a few minutes." : "Transcription failed." }, 502);
  }
  const out = await res.json() as { text?: string; duration?: number; words?: { word: string; start: number; end: number }[] };
  return json({
    text: (out.text ?? "").trim(),
    duration: out.duration ?? 0,
    words: (out.words ?? []).map((w) => ({ w: w.word, s: w.start, e: w.end })),
  });
});
