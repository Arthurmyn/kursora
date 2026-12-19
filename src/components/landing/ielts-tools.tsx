"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, AudioLines, BookOpenText, Flag, PencilLine, Sigma, Timer } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { bandFor, estimateGeneralReadingBand, formatBand, neededBand, overallBand } from "@/lib/tests/scoring";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";

const ICONS = [Sigma, AudioLines, BookOpenText, Flag, PencilLine, Timer];
const HALF_BANDS = Array.from({ length: 19 }, (_, i) => (18 - i) / 2);
const SKILLS = ["listening", "reading", "writing", "speaking"] as const;
type Skill = (typeof SKILLS)[number];

/** Free helpers on the /tools page. Everything is worked out in the browser; nothing is sent or stored. */
export function IeltsTools() {
  const t = useT().tools;
  const [open, setOpen] = useState(0);
  const panels = [<BandMixer key="mix" />, <RawScore key="l" section="listening" />, <RawScore key="r" section="reading" />, <GoalGap key="gap" />, <EssayDesk key="essay" />, <CueCard key="cue" />];
  const active = t.items[open];

  return (
    <section className="section section--page" aria-labelledby="tools-title">
      <p className="kicker">{t.kicker}</p>
      <h1 id="tools-title" className="section-title">{t.title}</h1>
      <p className="section-sub">{t.sub}</p>

      <ul className="tool-grid">
        {t.items.map((item, i) => {
          const Icon = ICONS[i];
          return (
            <li key={item.name}>
              <button type="button" className="tool-card" aria-pressed={i === open} aria-controls="tool-panel" onClick={() => setOpen(i)}>
                <span className="tool-card__icon"><Icon aria-hidden="true" /></span>
                <span>
                  <span className="tool-card__name">{item.name}</span>
                  <span className="tool-card__text">{item.text}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="tool-panel" id="tool-panel" role="region" aria-label={active.name}>
        <h2 className="tool-panel__title">{active.name}</h2>
        {/* All stay mounted, so switching tools does not lose an essay or stop a timer. */}
        {panels.map((panel, i) => (
          <div key={i} hidden={i !== open}>{panel}</div>
        ))}
        <a href="/signup" className="tool-panel__more">{t.more}<ArrowRight aria-hidden="true" /></a>
      </div>
    </section>
  );
}

/** A large result number with its caption, announced to screen readers when it changes. */
// A changed number rolls in from below; the ticking timers pass `roll={false}` to stay still.
function Result({ label, value, note, roll = true }: { label: string; value: string; note?: ReactNode; roll?: boolean }) {
  return (
    <div className="tool-result" role="status">
      <p className="tool-result__label">{label}</p>
      <p className="tool-result__value num">
        <span key={roll ? value : undefined} className={roll ? "tool-result__roll" : undefined}>{value}</span>
      </p>
      {note && <p className="tool-result__note">{note}</p>}
    </div>
  );
}

function BandSelect({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
  return (
    <Field label={label} htmlFor={id}>
      <Select id={id} value={value.toFixed(1)} onChange={(e) => onChange(Number(e.target.value))}>
        {HALF_BANDS.map((b) => <option key={b} value={b.toFixed(1)}>{b.toFixed(1)}</option>)}
      </Select>
    </Field>
  );
}

function BandMixer() {
  const t = useT().tools;
  const [bands, setBands] = useState<Record<Skill, number>>({ listening: 6.5, reading: 6.5, writing: 6, speaking: 6 });
  return (
    <div className="tool-split">
      <div className="grid grid-cols-2 gap-4">
        {SKILLS.map((s) => (
          <BandSelect key={s} id={`mix-${s}`} label={t[s]} value={bands[s]} onChange={(v) => setBands((b) => ({ ...b, [s]: v }))} />
        ))}
      </div>
      <Result label={t.overall} value={formatBand(overallBand(SKILLS.map((s) => bands[s])))} />
    </div>
  );
}

function RawScore({ section }: { section: "listening" | "reading" }) {
  const t = useT().tools;
  const [correct, setCorrect] = useState("30");
  const [general, setGeneral] = useState(false);
  const n = correct === "" ? null : Math.min(40, Math.max(0, Math.round(Number(correct) || 0)));
  const band = n === null ? null : section === "reading" && general ? estimateGeneralReadingBand(n) : bandFor(section, n, 40);
  return (
    <div className="tool-split">
      <div className="space-y-4">
        {section === "reading" && (
          <div className="tool-toggle" role="group" aria-label={t.reading}>
            <button type="button" aria-pressed={!general} onClick={() => setGeneral(false)}>{t.academic}</button>
            <button type="button" aria-pressed={general} onClick={() => setGeneral(true)}>{t.general}</button>
          </div>
        )}
        <Field label={t.correct} htmlFor={`raw-${section}`}>
          <Input id={`raw-${section}`} type="number" inputMode="numeric" min={0} max={40} value={correct} onChange={(e) => setCorrect(e.target.value)} className="num" />
        </Field>
      </div>
      <Result label={`${t[section]} · ${t.band}`} value={formatBand(band)} note={t.approx} />
    </div>
  );
}

function GoalGap() {
  const t = useT().tools;
  const [target, setTarget] = useState(7);
  const [missing, setMissing] = useState<Skill>("writing");
  const [bands, setBands] = useState<Record<Skill, number>>({ listening: 7, reading: 7, writing: 6, speaking: 6.5 });
  const known = SKILLS.filter((s) => s !== missing);
  const need = neededBand(known.map((s) => bands[s]), target);
  return (
    <div className="tool-split">
      <div className="grid grid-cols-2 gap-4">
        <BandSelect id="gap-target" label={t.target} value={target} onChange={setTarget} />
        <Field label={t.missing} htmlFor="gap-missing">
          <Select id="gap-missing" value={missing} onChange={(e) => setMissing(e.target.value as Skill)}>
            {SKILLS.map((s) => <option key={s} value={s}>{t[s]}</option>)}
          </Select>
        </Field>
        {known.map((s) => (
          <BandSelect key={s} id={`gap-${s}`} label={t[s]} value={bands[s]} onChange={(v) => setBands((b) => ({ ...b, [s]: v }))} />
        ))}
      </div>
      <Result label={t[missing]} value={formatBand(need)} note={need === null ? t.out : t.need(formatBand(need), t[missing])} />
    </div>
  );
}

/** Counts down from `seconds`. Uses the clock, not tick counting, so a background tab stays accurate. */
function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  const [deadline, setDeadline] = useState<number | null>(null);

  useEffect(() => {
    if (deadline === null) return;
    const id = window.setInterval(() => {
      const rest = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) setDeadline(null);
    }, 250);
    return () => window.clearInterval(id);
  }, [deadline]);

  return {
    left,
    running: deadline !== null,
    start: (from = left) => {
      setLeft(from);
      setDeadline(Date.now() + from * 1000);
    },
    pause: () => setDeadline(null),
    reset: (to = seconds) => {
      setDeadline(null);
      setLeft(to);
    },
  };
}

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const countWords = (text: string) => text.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const TASKS = { 1: { words: 150, seconds: 20 * 60 }, 2: { words: 250, seconds: 40 * 60 } } as const;

function EssayDesk() {
  const t = useT().tools;
  const [task, setTask] = useState<1 | 2>(2);
  const [text, setText] = useState("");
  const timer = useCountdown(TASKS[2].seconds);
  const min = TASKS[task].words;
  const words = countWords(text);
  const pick = (next: 1 | 2) => {
    setTask(next);
    timer.reset(TASKS[next].seconds);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="tool-toggle" role="group" aria-label={t.writing}>
          <button type="button" aria-pressed={task === 1} onClick={() => pick(1)}>{t.task1}</button>
          <button type="button" aria-pressed={task === 2} onClick={() => pick(2)}>{t.task2}</button>
        </div>
        <div className="flex items-center gap-2">
          <span className="num min-w-[4.5ch] text-xl font-semibold" role="timer">{clock(timer.left)}</span>
          <Button variant="primary" size="sm" disabled={timer.left === 0} onClick={() => (timer.running ? timer.pause() : timer.start())}>{timer.running ? t.pause : t.start}</Button>
          <Button size="sm" onClick={() => timer.reset(TASKS[task].seconds)}>{t.reset}</Button>
        </div>
      </div>
      <Field label={t.essay} htmlFor="essay-text">
        <Textarea id="essay-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.essayHint} />
      </Field>
      <div className="flex items-center gap-3" role="status">
        <span className="tool-meter" aria-hidden="true"><span style={{ width: `${Math.min(100, (words / min) * 100)}%` }} /></span>
        <span className={`num text-sm ${words >= min ? "font-semibold text-success" : "text-muted"}`}>{t.words(words, min)}</span>
      </div>
    </div>
  );
}

// Written for this page. Speaking is taken in English, so the cards stay in English in every language.
const CARDS: { topic: string; points: string[] }[] = [
  { topic: "Describe a skill you learned outside school.", points: ["what the skill is", "how you learned it", "what was difficult", "and explain how you use it now"] },
  { topic: "Describe a place in your city where you like to spend time.", points: ["where it is", "what you do there", "who you go with", "and explain why you like it"] },
  { topic: "Describe a time when you helped someone.", points: ["who you helped", "what the problem was", "what you did", "and explain how you felt afterwards"] },
  { topic: "Describe a book or film that changed your opinion.", points: ["what it was", "what it was about", "what you thought before", "and explain what changed"] },
  { topic: "Describe a goal you would like to reach in the next few years.", points: ["what the goal is", "when you set it", "what you are doing about it", "and explain why it matters to you"] },
  { topic: "Describe a piece of technology you use every day.", points: ["what it is", "when you started using it", "what you use it for", "and explain how life would differ without it"] },
  { topic: "Describe a journey that did not go as planned.", points: ["where you were going", "what went wrong", "what you did", "and explain what you learned"] },
  { topic: "Describe a person whose advice you trust.", points: ["who the person is", "how you met", "what advice they gave", "and explain why you trust them"] },
];

const PREP = 60;
const TALK = 120;

function CueCard() {
  const t = useT().tools;
  const [card, setCard] = useState(0);
  const [phase, setPhase] = useState<"idle" | "prep" | "talk">("idle");
  const timer = useCountdown(PREP);
  const finished = phase === "talk" && timer.left === 0;

  // The exam moves from preparation straight into the answer.
  if (phase === "prep" && timer.left === 0) {
    setPhase("talk");
    timer.start(TALK);
  }

  const stop = () => {
    setPhase("idle");
    timer.reset(PREP);
  };

  return (
    <div className="tool-split">
      <div>
        <p className="text-[17px] font-semibold" lang="en">{CARDS[card].topic}</p>
        <p className="mt-3 text-sm text-muted">{t.say}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted" lang="en">
          {CARDS[card].points.map((p) => <li key={p}>{p}</li>)}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          {phase === "idle" && <Button variant="primary" onClick={() => { setPhase("prep"); timer.start(PREP); }}>{t.startPrep}</Button>}
          {phase === "prep" && <Button variant="primary" onClick={() => { setPhase("talk"); timer.start(TALK); }}>{t.skip}</Button>}
          {phase !== "idle" && <Button onClick={stop}>{t.stop}</Button>}
          <Button onClick={() => { stop(); setCard((c) => (c + 1) % CARDS.length); }}>{t.newCard}</Button>
        </div>
      </div>
      <Result label={finished ? t.done : phase === "talk" ? t.talk : t.prep} value={clock(timer.left)} roll={false} />
    </div>
  );
}
