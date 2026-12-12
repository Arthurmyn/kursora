import { useSyncExternalStore } from "react";

/** Browser text-to-speech (local, no network). Returns false if unsupported. */
export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

const VOICE_KEY = "kursora:ui:voice";

/** Higher is better: British English first, then voices that name themselves natural/enhanced. */
function score(v: SpeechSynthesisVoice): number {
  let s = 0;
  if (v.lang.replace("_", "-") === "en-GB") s += 100;
  else if (/^en[-_](AU|IE|NZ|ZA)/.test(v.lang)) s += 40;
  else if (v.lang.startsWith("en")) s += 10;
  else return -1;
  if (/premium|enhanced|neural|natural|online/i.test(v.name)) s += 50;
  if (/google uk english|daniel|serena|oliver|kate|arthur|libby|ryan|sonia/i.test(v.name)) s += 25;
  if (/compact|eloquence|novelty|whisper|bad news|bells|boing|bubbles|cellos|jester|organ|trinoids|zarvox|albert|fred|junior|ralph|superstar/i.test(v.name)) s -= 80;
  return s;
}

let cached: SpeechSynthesisVoice[] = [];
let cachedKey = "";
/** English voices, best first. The array identity only changes when the voice list does. */
export function englishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return cached;
  const all = window.speechSynthesis.getVoices();
  const key = all.map((v) => v.voiceURI).join("|");
  if (key !== cachedKey) {
    cachedKey = key;
    cached = all.filter((v) => score(v) >= 0).sort((a, b) => score(b) - score(a));
  }
  return cached;
}

function subscribeVoices(cb: () => void) {
  if (!canSpeak()) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", cb);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", cb);
}

export function useEnglishVoices() {
  return useSyncExternalStore(subscribeVoices, englishVoices, () => []);
}

export function getVoiceChoice(): string {
  try {
    return window.localStorage.getItem(VOICE_KEY) ?? "";
  } catch {
    return "";
  }
}
export function setVoiceChoice(uri: string) {
  try {
    window.localStorage.setItem(VOICE_KEY, uri);
  } catch {
    /* not persisted */
  }
}

function currentVoice(): SpeechSynthesisVoice | undefined {
  const voices = englishVoices();
  const chosen = getVoiceChoice();
  return voices.find((v) => v.voiceURI === chosen) ?? voices[0];
}

let pending: ReturnType<typeof setTimeout> | undefined;
let run = 0;

/**
 * Reads the parts one after another, each as its own utterance, with a pause (gapMs) between them.
 * Speaking letters and digits one by one keeps the browser voice from rushing or swallowing them.
 * delayMs is a pause before the first part, so the listener is ready when it starts.
 */
export function speakParts(parts: string[], rate = 0.9, delayMs = 0, gapMs = 0) {
  if (!canSpeak() || parts.length === 0) return;
  const id = ++run;
  clearTimeout(pending);
  window.speechSynthesis.cancel();
  const step = (i: number) => {
    if (id !== run || i >= parts.length) return;
    const u = new SpeechSynthesisUtterance(parts[i]);
    u.lang = "en-GB";
    u.rate = rate;
    const voice = currentVoice();
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    }
    const advance = () => {
      if (id === run) pending = setTimeout(() => step(i + 1), gapMs);
    };
    u.onend = advance;
    u.onerror = advance;
    window.speechSynthesis.speak(u);
  };
  if (delayMs > 0) pending = setTimeout(() => step(0), delayMs);
  else step(0);
}

/** Reads the text aloud, after an optional pause (ms). */
export function speak(text: string, rate = 0.9, delayMs = 0) {
  speakParts([text], rate, delayMs);
}

export function stopSpeaking() {
  run++;
  clearTimeout(pending);
  if (canSpeak()) window.speechSynthesis.cancel();
}
