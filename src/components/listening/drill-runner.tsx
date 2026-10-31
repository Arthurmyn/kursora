"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, RotateCcw, Volume2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { DRILL_KINDS, checkDrill, makeDrills, type Drill, type DrillKind } from "@/lib/listening-drills";
import { getVoiceChoice, setVoiceChoice, speak, speakParts, stopSpeaking, useEnglishVoices } from "@/lib/speech";
import { actions } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Card, Kbd, Progress, Segmented } from "@/components/ui/misc";

const COUNT = 10;
type Result = { drill: Drill; input: string; ok: boolean };

/** Pause before a drill starts talking, so the first words are not missed. */
const START_DELAY_MS = 1000;

export function DrillRunner() {
  const preset = useSearchParams().get("kinds")?.split(",").filter((k): k is DrillKind => DRILL_KINDS.some((d) => d.value === k)) ?? [];
  const [kinds, setKinds] = useState<DrillKind[]>(preset.length ? preset : [DRILL_KINDS[0].value]);
  const [speed, setSpeed] = useState<"normal" | "slow">("normal");
  const [replay, setReplay] = useState<"free" | "once">("free");
  const [drills, setDrills] = useState<Drill[] | null>(null);
  const [index, setIndex] = useState(0);
  const [plays, setPlays] = useState(0);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [results, setResults] = useState<Result[]>([]);

  const voices = useEnglishVoices();
  const [voice, setVoice] = useState(() => getVoiceChoice());
  const rate = speed === "slow" ? 0.65 : 0.9;
  useEffect(() => () => stopSpeaking(), []);

  /** Letters and digits are spoken piece by piece; slow speed also stretches the pauses. */
  const say = (d: Drill, delayMs = 0) => speakParts(d.parts ?? [d.speech], rate, delayMs, (d.gap ?? 0) * (speed === "slow" ? 1.4 : 1));

  const play = (d: Drill, count: number) => {
    if (replay === "once" && count >= 1) return;
    say(d, START_DELAY_MS);
    setPlays(count + 1);
  };

  const start = () => {
    const list = makeDrills(kinds, COUNT);
    setDrills(list);
    setIndex(0);
    setResults([]);
    setInput("");
    setChecked(null);
    play(list[0], 0);
  };

  const finish = (all: Result[]) => {
    stopSpeaking();
    if (!drills) return;
    if (all.length === 0) return setDrills(null);
    setIndex(drills.length);
    const correct = all.filter((r) => r.ok).length;
    actions.logSession(correct, "listening");
    actions.addPractice({
      kind: "drill", correct, total: all.length,
      items: all.map((r) => ({ tag: r.drill.kind, prompt: r.drill.speech, user: r.input, key: r.drill.answer, ok: r.ok })),
    });
  };

  const next = () => {
    if (!drills) return;
    const n = index + 1;
    if (n >= drills.length) return finish(results);
    setIndex(n);
    setInput("");
    setChecked(null);
    play(drills[n], 0);
  };

  // Enter moves on after an answer has been checked.
  useEffect(() => {
    if (checked === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      e.preventDefault();
      next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toggleKind = (k: DrillKind) =>
    setKinds((cur) => (cur.includes(k) ? (cur.length > 1 ? cur.filter((x) => x !== k) : cur) : [...cur, k]));

  if (!drills) {
    return (
      <Card className="space-y-6 p-6 sm:p-8">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <p className="text-[13px] font-medium text-muted">What to practise</p>
            <button type="button" onClick={() => setKinds(kinds.length === DRILL_KINDS.length ? [DRILL_KINDS[0].value] : DRILL_KINDS.map((k) => k.value))} className="text-[13px] text-accent-ink underline underline-offset-2">
              {kinds.length === DRILL_KINDS.length ? "Only the first" : "Select all"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="What to practise">
            {DRILL_KINDS.map((k) => {
              const on = kinds.includes(k.value);
              return (
                <Button key={k.value} variant={on ? "primary" : "secondary"} onClick={() => toggleKind(k.value)} aria-pressed={on}>
                  {on && <Check className="size-4" />}{k.label}
                </Button>
              );
            })}
          </div>
          <p className="mt-2 text-[13px] text-subtle">{kinds.length === 1 ? DRILL_KINDS.find((k) => k.value === kinds[0])?.hint : `${kinds.length} topics mixed in one round.`}</p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <div className="space-y-2"><p className="text-[13px] font-medium text-muted">Speed</p><Segmented label="Speed" value={speed} onChange={setSpeed} options={[{ value: "normal", label: "Normal" }, { value: "slow", label: "Slow" }]} /></div>
          <div className="space-y-2"><p className="text-[13px] font-medium text-muted">Replays</p><Segmented label="Replays" value={replay} onChange={setReplay} options={[{ value: "free", label: "As many as you like" }, { value: "once", label: "Once, like the exam" }]} /></div>
        </div>
        <div className="max-w-sm space-y-2">
          <p className="text-[13px] font-medium text-muted">Voice</p>
          <div className="flex gap-2">
            <Select value={voice || voices[0]?.voiceURI || ""} onChange={(e) => { setVoice(e.target.value); setVoiceChoice(e.target.value); }} aria-label="Voice">
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
            </Select>
            <Button onClick={() => speak("The surname is spelt: M, A, C, K, double E, N, Z, I, E. The number is oh, seven, double nine.", rate)} aria-label="Test voice"><Volume2 className="size-4" /></Button>
          </div>
          <p className="text-xs text-subtle">Choose the most natural British voice. On a Mac, install an Enhanced or Premium voice (System Settings → Accessibility → Spoken Content → System voice → Manage voices), then reload.</p>
        </div>
        <div>
          <Button variant="primary" size="lg" onClick={start}><Volume2 className="size-4" />Start {COUNT} questions</Button>
          <p className="mt-3 text-sm text-subtle">Turn your sound on. The voice is your browser&apos;s British English voice, so quality depends on your device.</p>
        </div>
      </Card>
    );
  }

  const done = index >= drills.length;
  if (done) {
    const correct = results.filter((r) => r.ok).length;
    const wrong = results.filter((r) => !r.ok);
    return (
      <Card className="space-y-6 p-6 sm:p-8">
        <div>
          <p className="num text-6xl font-semibold tracking-[-0.04em]">{correct}<span className="text-muted">/{results.length}</span></p>
          <p className="mt-2 text-muted">{wrong.length === 0 ? "Perfect round." : "Listen again to the ones you missed."}</p>
        </div>
        {wrong.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {wrong.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <Button variant="ghost" size="icon" onClick={() => say(r.drill)} aria-label="Play again"><Volume2 className="size-4" /></Button>
                <span className="text-danger line-through">{r.input || "(empty)"}</span>
                <span className="font-medium text-success">{r.drill.answer}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <Button variant="primary" onClick={start}><RotateCcw className="size-4" />Another round</Button>
          <Button onClick={() => setDrills(null)}>Change topics</Button>
        </div>
      </Card>
    );
  }

  const d = drills[index];
  const hint = DRILL_KINDS.find((k) => k.value === d.kind)!;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checked !== null) return;
    const ok = checkDrill(d, input);
    setChecked(ok);
    setResults((r) => [...r, { drill: d, input: input.trim(), ok }]);
  };

  return (
    <Card className="space-y-6 p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <Progress value={index} max={drills.length} label="Round progress" className="flex-1" />
        <span className="num text-sm text-muted">{index + 1} / {drills.length}</span>
        <Button size="sm" onClick={() => finish(results)}>{results.length === 0 ? "Quit" : "Finish round"}</Button>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="primary" size="lg" onClick={() => play(d, plays)} disabled={replay === "once" && plays >= 1}><Volume2 className="size-4" />{plays === 0 ? "Play" : replay === "once" && plays >= 1 ? "Played" : "Play again"}</Button>
        <p className="text-sm text-muted">{hint.label}. {hint.hint}</p>
      </div>
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <Input key={index} value={input} onChange={(e) => setInput(e.target.value)} disabled={checked !== null} autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="Your answer" className="max-w-sm text-lg" />
        {checked === null && <Button type="submit" variant="primary">Check</Button>}
      </form>
      {checked !== null && (
        <div role="status" className={cn("flex flex-wrap items-center gap-3 rounded-xl px-4 py-3", checked ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
          {checked ? <Check className="size-5" strokeWidth={2.5} /> : <X className="size-5" strokeWidth={2.5} />}
          <span className="font-medium">{checked ? "Correct" : `Answer: ${d.answer}`}</span>
          <Button className="ml-auto" variant="primary" size="sm" onClick={next}>{index + 1 < drills.length ? "Next" : "Finish"} <Kbd>Enter</Kbd></Button>
        </div>
      )}
      {checked !== null && !checked && <p className="text-sm text-muted">What was said: <span className="text-fg">{d.speech}</span></p>}
    </Card>
  );
}
