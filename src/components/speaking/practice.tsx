"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Volume2 } from "lucide-react";
import { cn, uid } from "@/lib/cn";
import { saveRecording } from "@/lib/recordings";
import { canSpeak, speak } from "@/lib/speech";
import { fmtClock } from "@/lib/speaking";
import { useRecorder, type Take } from "@/hooks/use-recorder";
import { actions } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Card, Kbd } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { Meter, MicButton, RecordingItem, useRecordings } from "./ui";

async function persist(take: Take, part: 1 | 2 | 3, topic: string, question: string) {
  try {
    await saveRecording({ id: uid(), createdAt: new Date().toISOString(), part, topic, question, durationSec: take.durationSec, mime: take.mime, blob: take.blob });
    toast("Recording saved");
    actions.logSession(1, "speaking");
    return true;
  } catch (e) {
    toast(e instanceof Error ? e.message : "The recording could not be saved", "error");
    return false;
  }
}

function GuideLink({ href }: { href: string | null }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-line-strong px-3 text-[13px] font-medium hover:bg-surface-2">
      <BookOpen className="size-3.5" />Open guide
    </a>
  );
}

function RecorderMessage({ state, message }: { state: string; message: string }) {
  if (!message || (state !== "denied" && state !== "unsupported" && state !== "error")) return null;
  return <p role="alert" className="mx-auto mt-3 max-w-md rounded-xl bg-danger-soft px-4 py-2.5 text-center text-sm text-danger">{message}</p>;
}

/** Parts 1 and 3 (and Part 2 follow-ups): one question at a time, record, play back, repeat. */
export function QuestionPractice({
  part, title, questions, guide, onBack,
}: { part: 1 | 3; title: string; questions: string[]; guide: string | null; onBack: () => void }) {
  const [idx, setIdx] = useState(0);
  const [hidden, setHidden] = useState(false);
  const rec = useRecorder();
  const { items } = useRecordings();
  const q = questions[idx];
  const mine = items.filter((r) => r.part === part && r.topic === title && r.question === q);
  const live = rec.state === "recording";
  const toggleRef = useRef<() => void>(() => {});

  const toggle = async () => {
    if (live) {
      const take = await rec.stop();
      if (take) await persist(take, part, title, q);
    } else {
      await rec.start();
    }
  };

  useEffect(() => {
    toggleRef.current = toggle;
  });

  const go = async (d: number) => {
    if (live) {
      const take = await rec.stop();
      if (take) await persist(take, part, title, q);
    }
    setIdx((i) => Math.max(0, Math.min(questions.length - 1, i + d)));
  };
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, button, a, dialog[open]") || e.metaKey || e.ctrlKey) return;
      if (e.key.toLowerCase() === "r") toggleRef.current();
      if (e.key === "ArrowRight") void goRef.current(1);
      if (e.key === "ArrowLeft") void goRef.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="size-4" />All topics</Button>
        <GuideLink href={guide} />
      </div>

      <Card className="p-6 sm:p-10">
        <p className="text-sm text-muted">Part {part} · {title}</p>
        <div className="mt-2 flex items-center gap-1.5" aria-label={`Question ${idx + 1} of ${questions.length}`}>
          {questions.map((_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i === idx ? "bg-accent" : i < idx ? "bg-accent/40" : "bg-line")} />)}
        </div>

        <div className="mt-8 min-h-[7.5rem]">
          {hidden ? (
            <p className="text-lg text-subtle">The question is hidden. Press “Hear it” to listen, as in the real test.</p>
          ) : (
            <h2 key={idx} className="rise text-3xl font-semibold leading-[1.15] tracking-[-0.03em] sm:text-4xl">{q}</h2>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {canSpeak() && <Button size="sm" onClick={() => speak(q)}><Volume2 className="size-4" />Hear it</Button>}
          <Button size="sm" variant="ghost" onClick={() => setHidden((h) => !h)}>{hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}{hidden ? "Show text" : "Hide text"}</Button>
        </div>

        <div className="mt-10 flex flex-col items-center gap-3 border-t border-line pt-8">
          <Meter levels={rec.levels} live={live} />
          <MicButton recording={live} busy={rec.state === "requesting"} onClick={toggle} />
          <p className="num text-sm text-muted" aria-live="polite">
            {rec.state === "requesting" ? "Waiting for the microphone…" : live ? `Recording ${fmtClock(rec.elapsed)} · press again to stop and save` : "Press to start recording your answer"}
          </p>
          <RecorderMessage state={rec.state} message={rec.message} />
        </div>
      </Card>

      <div className="mt-4 flex items-center justify-between gap-3">
        <Button onClick={() => go(-1)} disabled={idx === 0}><ArrowLeft className="size-4" />Previous</Button>
        <span className="num text-sm text-muted">{idx + 1} / {questions.length}</span>
        <Button variant="primary" onClick={() => go(1)} disabled={idx === questions.length - 1}>Next<ArrowRight className="size-4" /></Button>
      </div>
      <p className="mt-3 text-center text-xs text-subtle"><Kbd>R</Kbd> record / stop · <Kbd>←</Kbd> <Kbd>→</Kbd> questions</p>

      {mine.length > 0 && (
        <section className="mt-8" aria-label="Your recordings for this question">
          <h3 className="mb-3 text-sm font-medium text-muted">Your recordings for this question ({mine.length})</h3>
          <ul className="space-y-3">{mine.map((r) => <RecordingItem key={r.id} rec={r} />)}</ul>
        </section>
      )}
    </div>
  );
}

type Stage = "ready" | "prep" | "speak" | "done";
const PREP = 60;
const SPEAK = 120;

/** Part 2: one minute to prepare (with notes), then up to two minutes of recorded speech. */
export function Part2Practice({
  title, points, guide, followUps, onBack, onFollowUps,
}: { title: string; points: string[]; guide: string | null; followUps: string[]; onBack: () => void; onFollowUps: () => void }) {
  const [stage, setStage] = useState<Stage>("ready");
  const [left, setLeft] = useState(PREP);
  const [notes, setNotes] = useState("");
  const rec = useRecorder();
  const { items } = useRecordings();
  const endsAt = useRef(0);
  const mine = items.filter((r) => r.part === 2 && r.topic === title);

  const finish = async () => {
    const take = await rec.stop();
    if (take) await persist(take, 2, title, title);
    setStage("done");
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  const beginSpeaking = async () => {
    const ok = await rec.start();
    if (!ok) {
      setStage("ready");
      return;
    }
    endsAt.current = Date.now() + SPEAK * 1000;
    setLeft(SPEAK);
    setStage("speak");
  };
  const beginRef = useRef(beginSpeaking);
  useEffect(() => {
    beginRef.current = beginSpeaking;
  });

  const startPrep = () => {
    endsAt.current = Date.now() + PREP * 1000;
    setLeft(PREP);
    setStage("prep");
  };

  useEffect(() => {
    if (stage !== "prep" && stage !== "speak") return;
    const t = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        clearInterval(t);
        if (stage === "prep") void beginRef.current();
        else void finishRef.current();
      }
    }, 250);
    return () => clearInterval(t);
  }, [stage]);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="size-4" />All cards</Button>
        <GuideLink href={guide} />
      </div>

      <Card className="p-6 sm:p-10">
        <p className="text-sm text-muted">Part 2 · Cue card</p>
        <div className="mt-4 rounded-2xl border border-line-strong bg-tint p-6 sm:p-7">
          <h2 className="text-2xl font-semibold leading-[1.2] tracking-[-0.02em] sm:text-3xl">{title.replace(/\.$/, "")}</h2>
          <p className="mt-4 text-sm font-medium">You should say:</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px]">{points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>

        {stage === "prep" && (
          <div className="mt-6">
            <label htmlFor="notes" className="mb-1.5 block text-sm font-medium">Your notes <span className="font-normal text-subtle">(only you see these)</span></label>
            <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} autoFocus className="w-full rounded-[10px] border border-line-strong bg-surface p-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" placeholder="Jot down a few keywords…" />
          </div>
        )}

        <div className="mt-8 flex flex-col items-center gap-3 border-t border-line pt-8">
          {stage === "ready" && (
            <>
              <Button variant="primary" size="lg" onClick={startPrep}>Start 1-minute preparation</Button>
              <p className="max-w-md text-center text-sm text-muted">After a minute your recording starts on its own and runs for up to 2 minutes. You can stop sooner.</p>
              <RecorderMessage state={rec.state} message={rec.message} />
            </>
          )}
          {stage === "prep" && (
            <>
              <p className="text-sm text-muted">Preparation</p>
              <p className="num text-6xl font-semibold tracking-[-0.04em]" aria-live="off">{fmtClock(left)}</p>
              <Button onClick={() => void beginSpeaking()}>Skip preparation and start speaking</Button>
            </>
          )}
          {stage === "speak" && (
            <>
              <Meter levels={rec.levels} live />
              <p className="num text-5xl font-semibold tracking-[-0.04em]">{fmtClock(left)}</p>
              <MicButton recording onClick={() => void finish()} />
              <p className="text-sm text-muted">Recording · press to stop and save</p>
            </>
          )}
          {stage === "done" && (
            <>
              <p className="text-lg font-semibold">Well done. Your answer is saved.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => { setStage("ready"); setLeft(PREP); }}>Try again</Button>
                {followUps.length > 0 && <Button variant="primary" onClick={onFollowUps}>Practise Part 3 questions<ArrowRight className="size-4" /></Button>}
              </div>
            </>
          )}
        </div>
      </Card>

      {mine.length > 0 && (
        <section className="mt-8" aria-label="Your recordings for this card">
          <h3 className="mb-3 text-sm font-medium text-muted">Your recordings for this card ({mine.length})</h3>
          <ul className="space-y-3">{mine.map((r) => <RecordingItem key={r.id} rec={r} />)}</ul>
        </section>
      )}
    </div>
  );
}
