"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { LEVEL_QUESTIONS, scoreLevel } from "@/data/level-check";
import { defaultProfile } from "@/lib/profile";
import { actions, useApp } from "@/hooks/use-app";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, PageHeader, Progress } from "@/components/ui/misc";

export default function LevelCheckPage() {
  const app = useApp();
  const [picks, setPicks] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [saved, setSaved] = useState<ReturnType<typeof scoreLevel> | null>(null);
  const n = picks.length;
  const q = LEVEL_QUESTIONS[n];

  const finish = (all: number[]) => {
    const oks = LEVEL_QUESTIONS.map((x, i) => all[i] === x.answer);
    const result = scoreLevel(oks);
    const p = app.settings.profile ?? defaultProfile();
    actions.updateSettings({ profile: { ...p, level: { at: new Date().toISOString(), ...result } } });
    actions.addPractice({
      kind: "level", correct: result.correct, total: result.total,
      items: LEVEL_QUESTIONS.map((x, i) => ({ tag: `${x.level} ${x.kind}`, prompt: x.text, user: x.options[all[i]] ?? "", key: x.options[x.answer], ok: oks[i] })),
    });
    setSaved(result);
  };

  const next = () => {
    if (chosen === null) return;
    const all = [...picks, chosen];
    setPicks(all);
    setChosen(null);
    if (all.length === LEVEL_QUESTIONS.length) finish(all);
  };

  if (saved) {
    const wrong = LEVEL_QUESTIONS.map((x, i) => ({ x, i })).filter(({ x, i }) => picks[i] !== x.answer);
    return (
      <>
        <PageHeader title="Your level" />
        <Card className="space-y-6 p-6 sm:p-8">
          <div>
            <p className="num text-6xl font-semibold tracking-[-0.04em]">≈ {saved.band.toFixed(1)}</p>
            <p className="mt-2 text-muted">Level {saved.cefr} · {saved.correct} of {saved.total} correct</p>
          </div>
          <p className="max-w-[60ch] text-sm text-subtle">This is a rough estimate of your grammar and vocabulary, not a score for the exam. Treat it as a starting point (give or take a band) and replace it with real Listening and Reading test results.</p>
          {wrong.length > 0 && (
            <ul className="divide-y divide-line rounded-xl border border-line text-sm">
              {wrong.map(({ x, i }) => (
                <li key={i} className="space-y-1 px-4 py-3">
                  <p className="text-muted">{x.level} · {x.kind}</p>
                  <p>{x.text.replace("___", x.options[x.answer])}</p>
                  <p><span className="text-danger line-through">{x.options[picks[i]]}</span> <span className="font-medium text-success">{x.options[x.answer]}</span></p>
                </li>
              ))}
            </ul>
          )}
          <LinkButton href="/app/profile" variant="primary">Back to profile</LinkButton>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Level check" description="24 quick questions on grammar and vocabulary, from B1 to C2. About 10 minutes. Pick the best answer; there is no timer." />
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <Progress value={n} max={LEVEL_QUESTIONS.length} label="Level check progress" className="flex-1" />
          <span className="num text-sm text-muted">{n + 1} / {LEVEL_QUESTIONS.length}</span>
        </div>
        <p className="text-2xl leading-snug tracking-[-0.02em]" key={n}>{q.text}</p>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Answer">
          {q.options.map((o, i) => (
            <button
              key={o}
              role="radio"
              aria-checked={chosen === i}
              onClick={() => setChosen(i)}
              className={cn("flex h-12 items-center justify-between rounded-xl border px-4 text-left text-[15px] transition-colors", chosen === i ? "border-accent bg-accent-soft text-accent-ink" : "border-line-strong bg-surface hover:bg-surface-2")}
            >
              {o}{chosen === i && <Check className="size-4" strokeWidth={2.5} />}
            </button>
          ))}
        </div>
        <div className="flex justify-between">
          <LinkButton href="/app/profile" variant="ghost"><X className="size-4" />Quit</LinkButton>
          <Button variant="primary" onClick={next} disabled={chosen === null}>{n + 1 === LEVEL_QUESTIONS.length ? "Finish" : "Next"}</Button>
        </div>
      </Card>
    </>
  );
}
