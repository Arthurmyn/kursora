"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Check, Eye, Play, Volume2, X } from "lucide-react";
import { checkDrill, makeDrills, type Drill } from "@/lib/listening-drills";
import { speak, speakParts, stopSpeaking } from "@/lib/speech";
import { dueItems } from "@/lib/stats";
import type { Section } from "@/lib/tests/types";
import type { VocabItem } from "@/lib/types";
import { useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/fields";
import { Progress } from "@/components/ui/misc";

const listens = (s: Section) => s === "listening" || s === "mock";

/** A two-minute warm-up before a test: sound and three quick drills for Listening, five of your words for Reading and Writing. */
export function WarmupDialog({ open, section, href, onClose }: { open: boolean; section: Section; href: string; onClose: () => void }) {
  const router = useRouter();
  const go = () => {
    stopSpeaking();
    onClose();
    router.push(href);
  };
  return (
    <Dialog
      open={open}
      onClose={() => { stopSpeaking(); onClose(); }}
      title="Warm-up"
      description={listens(section) ? "Check the sound and tune your ear. About two minutes." : "Wake up your vocabulary before you read or write. About two minutes."}
    >
      {open && (listens(section) ? <ListeningWarmup onDone={go} /> : <WordsWarmup onDone={go} />)}
    </Dialog>
  );
}

function ListeningWarmup({ onDone }: { onDone: () => void }) {
  const drills = useMemo<Drill[]>(() => makeDrills(["numbers", "spelling", "times"], 3), []);
  const [i, setI] = useState(0);
  const [input, setInput] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  const [heard, setHeard] = useState(false);
  const d = drills[i];
  const done = i >= drills.length;

  useEffect(() => () => stopSpeaking(), []);
  const play = () => speakParts(d.parts ?? [d.speech], 0.9, 400, d.gap ?? 0);
  const next = () => { setI(i + 1); setInput(""); setOk(null); };

  return (
    <div className="space-y-5 pb-1">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => { speak("Sound check. One, two, three.", 0.9); setHeard(true); }}><Volume2 className="size-4" />Play a sound check</Button>
        <span className="text-sm text-muted">{heard ? "Heard it? Turn the volume to a comfortable level." : "Put your headphones on and press the button."}</span>
      </div>

      {!done ? (
        <div className="space-y-3 rounded-2xl border border-line p-4">
          <Progress value={i} max={drills.length} label="Warm-up progress" />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={play}><Play className="size-4" />Play</Button>
            <span className="text-sm text-muted">Question {i + 1} of {drills.length}</span>
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (ok === null) setOk(checkDrill(d, input)); else next(); }}>
            <Input value={input} onChange={(e) => setInput(e.target.value)} disabled={ok !== null} placeholder="Type what you hear" aria-label="Your answer" autoFocus />
            <Button type="submit">{ok === null ? "Check" : "Next"}</Button>
          </form>
          {ok !== null && (
            <p role="status" className={ok ? "flex items-center gap-2 text-sm text-success" : "flex items-center gap-2 text-sm text-danger"}>
              {ok ? <Check className="size-4" /> : <X className="size-4" />}{ok ? "Correct" : `Answer: ${d.answer}`}
            </p>
          )}
        </div>
      ) : (
        <p className="rounded-2xl bg-accent-soft p-4 text-sm font-medium text-accent-ink">Your ears are warm. Good luck.</p>
      )}

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onDone}>{done ? "Start the test" : "Skip warm-up"}</Button>
      </div>
    </div>
  );
}

function pickWords(items: VocabItem[], due: VocabItem[]): VocabItem[] {
  const pool = [...due, ...items.filter((x) => !due.includes(x))];
  return pool.slice(0, 5);
}

function WordsWarmup({ onDone }: { onDone: () => void }) {
  const app = useApp();
  const words = useMemo(() => pickWords(app.items, dueItems(app)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const w = words[i];
  const done = i >= words.length;

  return (
    <div className="space-y-5 pb-1">
      {words.length === 0 ? (
        <p className="rounded-2xl border border-line p-4 text-sm text-muted">No words in your library yet. Take a breath, check the time limit and start when you are ready.</p>
      ) : !done ? (
        <div className="space-y-3 rounded-2xl border border-line p-4">
          <Progress value={i} max={words.length} label="Warm-up progress" />
          <p className="text-sm text-muted">Word {i + 1} of {words.length}. Say what it means, then check.</p>
          <p className="text-3xl font-semibold tracking-[-0.03em]">{w.term}</p>
          {shown ? (
            <div className="space-y-1">
              <p className="text-lg">{w.translation || w.definition || "(no translation yet)"}</p>
              {w.example && <p className="text-sm italic text-muted">{w.example}</p>}
            </div>
          ) : null}
          <div className="flex gap-2">
            {!shown ? <Button onClick={() => setShown(true)}><Eye className="size-4" />Show meaning</Button> : <Button variant="primary" onClick={() => { setShown(false); setI(i + 1); }}>Next</Button>}
            <Button variant="ghost" size="icon" onClick={() => speak(w.term, 0.85)} aria-label="Hear the word"><Volume2 className="size-4" /></Button>
          </div>
        </div>
      ) : (
        <p className="rounded-2xl bg-accent-soft p-4 text-sm font-medium text-accent-ink">Words are fresh. Good luck.</p>
      )}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onDone}>{done || words.length === 0 ? "Start the test" : "Skip warm-up"}</Button>
      </div>
    </div>
  );
}
