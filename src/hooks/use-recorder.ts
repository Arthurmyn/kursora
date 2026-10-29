"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "requesting" | "recording" | "denied" | "unsupported" | "error";
export interface Take { blob: Blob; mime: string; durationSec: number }

const MIMES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
const BARS = 36;

/** Microphone recording with a live level meter. Everything stays in the browser. */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const [message, setMessage] = useState("");

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const histRef = useRef<number[]>(Array(BARS).fill(0));
  const resolveRef = useRef<((t: Take | null) => void) | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const supported = () => typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  const start = useCallback(async () => {
    if (!supported()) {
      setState("unsupported");
      setMessage(window.isSecureContext ? "This browser cannot record audio." : "Recording needs a secure (https) connection.");
      return false;
    }
    setState("requesting");
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      const mime = MIMES.find((m) => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.onstop = () => {
        const type = rec.mimeType || mime || "audio/webm";
        const durationSec = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
        const blob = new Blob(chunksRef.current, { type });
        cleanup();
        setState("idle");
        resolveRef.current?.(blob.size > 0 ? { blob, mime: type, durationSec } : null);
        resolveRef.current = null;
      };
      recRef.current = rec;

      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      ctxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);

      startRef.current = Date.now();
      rec.start(250);
      setElapsed(0);
      setState("recording");
      timerRef.current = setInterval(() => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const level = Math.min(1, Math.sqrt(sum / buf.length) * 3.2);
        histRef.current = [...histRef.current.slice(1), level];
        setLevels(histRef.current);
        setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
      }, 80);
      return true;
    } catch (e) {
      cleanup();
      const name = e instanceof DOMException ? e.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        setState("denied");
        setMessage("The microphone is blocked. Allow it from the lock icon in the address bar, then try again.");
      } else if (name === "NotFoundError") {
        setState("error");
        setMessage("No microphone was found. Plug one in or check your system settings.");
      } else {
        setState("error");
        setMessage("Recording could not start. Check your microphone and try again.");
      }
      return false;
    }
  }, [cleanup]);

  /** Stops and resolves with the take, or null if nothing was captured. */
  const stop = useCallback(
    () =>
      new Promise<Take | null>((resolve) => {
        const rec = recRef.current;
        if (!rec || rec.state === "inactive") return resolve(null);
        resolveRef.current = resolve;
        rec.stop();
        histRef.current = Array(BARS).fill(0);
        setLevels(histRef.current);
      }),
    [],
  );

  return { state, elapsed, levels, message, start, stop };
}
