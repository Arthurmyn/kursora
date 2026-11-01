"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileText, LoaderCircle, Mic, Square, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { deleteRecording, extensionFor, listRecordings, onRecordingsChange, saveRecording, type Recording } from "@/lib/recordings";
import { transcribe, usedTerms } from "@/lib/transcribe";
import { useApp } from "@/hooks/use-app";
import { useCloud } from "@/hooks/use-cloud";
import { fmtClock } from "@/lib/speaking";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

export function Meter({ levels, live }: { levels: number[]; live: boolean }) {
  return (
    <div className="flex h-14 items-center justify-center gap-[3px]" aria-hidden>
      {levels.map((l, i) => (
        <span
          key={i}
          className={cn("w-[3px] rounded-full transition-[height] duration-100", live ? "bg-accent" : "bg-line-strong")}
          style={{ height: `${live ? 6 + l * 48 : 6}px` }}
        />
      ))}
    </div>
  );
}

export function MicButton({ recording, busy, onClick, label }: { recording: boolean; busy?: boolean; onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      aria-label={label ?? (recording ? "Stop recording" : "Start recording")}
      className={cn(
        "grid size-[76px] place-items-center rounded-full text-white transition-[background-color,transform] duration-200 active:scale-95 disabled:opacity-50",
        recording ? "rec-live bg-danger" : "bg-accent hover:bg-accent-hover",
      )}
    >
      {recording ? <Square className="size-7 fill-current" /> : <Mic className="size-8" strokeWidth={1.75} />}
    </button>
  );
}

function useObjectUrl(blob: Blob) {
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return url;
}

export function useRecordings() {
  const [state, setState] = useState<{ items: Recording[]; loading: boolean; error: string }>({ items: [], loading: true, error: "" });
  useEffect(() => {
    let alive = true;
    const load = () =>
      listRecordings()
        .then((items) => alive && setState({ items, loading: false, error: "" }))
        .catch((e: Error) => alive && setState((s) => ({ ...s, loading: false, error: e.message })));
    load();
    const off = onRecordingsChange(load);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return state;
}

export function RecordingItem({ rec, showQuestion = false }: { rec: Recording; showQuestion?: boolean }) {
  const url = useObjectUrl(rec.blob);
  const [confirm, setConfirm] = useState(false);
  const app = useApp();
  const cloud = useCloud();
  const signedIn = !!cloud.email;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = rec.transcript;
  const terms = useMemo(() => (t ? usedTerms(t.text, app.items) : []), [t, app.items]);

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      await saveRecording({ ...rec, transcript: await transcribe(rec.blob) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transcription failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-2xl border border-line bg-surface p-4">
      {showQuestion && (
        <p className="mb-2 text-sm"><span className="text-subtle">Part {rec.part} · {rec.topic}</span><br /><span className="font-medium">{rec.question}</span></p>
      )}
      <audio controls src={url} preload="metadata" className="h-10 w-full" />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-subtle">
        <span className="num">{new Date(rec.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · {fmtClock(rec.durationSec)}</span>
        <span className="flex items-center gap-1">
          <a href={url} download={`speaking-part${rec.part}-${rec.createdAt.slice(0, 10)}.${extensionFor(rec.mime)}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-muted hover:bg-surface-2 hover:text-fg"><Download className="size-3.5" />Download</a>
          <Button variant="ghost" size="sm" onClick={() => void run()} disabled={busy || !signedIn} title={signedIn ? undefined : "Sign in under Cloud backup to transcribe"} aria-label={t ? "Transcribe again" : "Transcribe"}>
            {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <FileText className="size-3.5" />}{busy ? "Transcribing…" : t ? "Again" : "Transcribe"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirm(true)} aria-label="Delete recording"><Trash2 className="size-3.5" />Delete</Button>
        </span>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {!t && !error && !signedIn && <p className="mt-2 text-xs text-subtle">Sign in under Cloud backup to turn this recording into text.</p>}
      {t && (
        <div className="mt-3 space-y-3 border-t border-line pt-3">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{t.text || <span className="text-subtle">(no speech found)</span>}</p>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
            <div><dt className="text-subtle">Words</dt><dd className="num text-base font-semibold">{t.words}</dd></div>
            <div><dt className="text-subtle">Pace</dt><dd className="num text-base font-semibold">{t.wpm || "–"}<span className="ml-1 text-xs font-normal text-muted">wpm</span></dd></div>
            <div><dt className="text-subtle">Fillers</dt><dd className="num text-base font-semibold">{t.fillers}</dd></div>
            <div><dt className="text-subtle">Long pauses</dt><dd className="num text-base font-semibold">{t.pauses}{t.pauses > 0 && <span className="ml-1 text-xs font-normal text-muted">longest {t.longestPause}s</span>}</dd></div>
          </dl>
          {t.repeats.length > 0 && <p className="text-[13px] text-muted">Repeated often: {t.repeats.map(([w, n]) => `${w} ×${n}`).join(", ")}</p>}
          {terms.length > 0 && <p className="text-[13px] text-muted">Your vocabulary used: <span className="font-medium text-fg">{terms.join(", ")}</span></p>}
          <p className="text-xs text-subtle">Whisper tends to tidy speech, so the counts are a guide. A natural pace is roughly 110 to 160 words per minute.</p>
        </div>
      )}
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        danger
        confirmLabel="Delete"
        title="Delete this recording?"
        description="The audio is removed from this browser. This cannot be undone."
        onConfirm={() => deleteRecording(rec.id).then(() => toast("Recording deleted")).catch(() => toast("Could not delete the recording", "error"))}
      />
    </li>
  );
}
