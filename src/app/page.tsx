"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookText, Check, Plus, Sparkles, Target } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatRelative } from "@/lib/dates";
import { currentPlanDay, planDays } from "@/lib/plan";
import { dueItems, needsPractice, statusCounts, todayCounts } from "@/lib/stats";
import type { Activity, AppData } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { GoalsDialog } from "@/components/goals-dialog";
import { DailyAddDialog } from "@/components/vocab/daily-add";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Progress } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

function describe(a: Activity, items: AppData["items"]): string {
  const term = items.find((i) => i.id === a.itemId)?.term;
  switch (a.kind) {
    case "learned": return `Learned “${term ?? "a word"}”`;
    case "review": return `Reviewed “${term ?? "a word"}” · ${a.rating === "again" ? "Again" : a.rating === "hard" ? "Hard" : "Easy"}`;
    case "sentence": return `Saved a sentence for “${term ?? "a word"}”`;
    case "session": return a.detail === "listening" ? `Finished a listening drill (${a.count} correct)` : `Finished a ${a.detail === "review" ? "review" : "flashcard"} session (${a.count} cards)`;
    case "test": return `Finished ${a.detail ?? "a test"}`;
    case "import": return `Imported ${a.count} ${a.count === 1 ? "entry" : "entries"}${a.detail ? ` from ${a.detail}` : ""}`;
  }
}

export default function Dashboard() {
  const app = useApp();
  const [goals, setGoals] = useState(false);
  const [adding, setAdding] = useState(false);
  const now = new Date();
  const due = dueItems(app, now);
  const counts = statusCounts(app);
  const today = todayCounts(app, now);
  const practice = needsPractice(app);
  const recent = [...app.activity].reverse().slice(0, 7);
  const { dailyNewGoal, dailyReviewGoal } = app.settings;
  const days = planDays(app);
  const curDay = currentPlanDay(days);
  const planStarted = days.reduce((a, d) => a + d.started, 0);
  const planTotal = days.reduce((a, d) => a + d.total, 0);

  if (app.items.length === 0) {
    return (
      <>
        <PageHeader title="Welcome" description="Build your IELTS vocabulary one word at a time." />
        <EmptyState
          icon={<BookText />}
          title="Start with some vocabulary"
          description="Load the 30-day plan or the small sample set, or bring in your own words."
          actions={
            <>
              <Button variant="primary" onClick={() => { actions.loadPlan(); toast("30-day plan loaded"); }}><Sparkles className="size-4" />Load 30-day plan</Button>
              <Button onClick={() => { actions.loadSamples(); toast("Sample vocabulary loaded"); }}>Load sample set</Button>
              <LinkButton href="/library/import">Import PDF or CSV</LinkButton>
            </>
          }
        />
      </>
    );
  }

  // Where "Continue Learning" leads, and why.
  const newLeft = counts.new;
  let href = "/flashcards";
  let hint = "Practise with flashcards";
  if (curDay && (today.learned < dailyNewGoal || due.length === 0)) { href = `/learn?day=${curDay.day}`; hint = `Day ${curDay.day} of your plan · ${curDay.started} of ${curDay.total} words started`; }
  else if (today.learned < dailyNewGoal && newLeft > 0) { href = "/learn"; hint = `Learn new words (${today.learned}/${dailyNewGoal} today)`; }
  else if (due.length > 0) { href = "/review"; hint = `${due.length} ${due.length === 1 ? "word is" : "words are"} due for review`; }
  else if (newLeft > 0) { href = "/learn"; hint = "Daily goal reached. Keep going with new words"; }

  const stats = [
    { label: "Vocabulary", value: app.items.length },
    { label: "Learned today", value: today.learned },
    { label: "Due for review", value: due.length },
    { label: "Mastered", value: counts.mastered },
  ];

  return (
    <>
      <section className="rise pb-10 pt-2 md:pt-6">
        <h1 className="max-w-[16ch] text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[5rem]">
          Know your words
          <span className="block text-muted">and what to learn next.</span>
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg text-muted">
          {due.length > 0 ? `${due.length} ${due.length === 1 ? "word is" : "words are"} due for review today. ` : "Nothing is due for review today. "}
          {newLeft > 0 ? `${newLeft} new ${newLeft === 1 ? "word is" : "words are"} waiting to be learned.` : "Every word has been started."}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <LinkButton href={href} variant="primary" size="lg">Continue Learning<ArrowRight className="size-4" /></LinkButton>
          <Button size="lg" onClick={() => setAdding(true)}><Plus className="size-4" />Add today&apos;s words</Button>
          {due.length > 0 && href !== "/review" && (
            <Link href="/review" className="border-b-2 border-line-strong pb-0.5 font-medium hover:border-fg">Review {due.length} due {due.length === 1 ? "word" : "words"}</Link>
          )}
        </div>
        <p className="mt-3 text-sm text-subtle">{hint}</p>
      </section>

      <dl className="mb-12 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-surface px-5 py-4">
            <dd className="num text-3xl font-semibold tracking-[-0.03em]">{s.value}</dd>
            <dt className="text-[13px] text-muted">{s.label}</dt>
          </div>
        ))}
      </dl>

      {days.length > 0 && (
        <section className="mb-12" aria-labelledby="plan-h">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <h2 id="plan-h" className="max-w-[18ch] text-3xl font-semibold leading-[1.1] tracking-[-0.035em] sm:text-4xl">
              {days.length} days, {planTotal} words.
            </h2>
            <span className="num text-sm text-muted">{planStarted} of {planTotal} started</span>
          </div>
          <ol className="grid grid-cols-6 gap-2 sm:grid-cols-10" aria-label="Plan days">
            {days.map((d) => {
              const done = d.started >= d.total;
              const current = curDay?.day === d.day;
              const pct = d.total ? (d.started / d.total) * 100 : 0;
              return (
                <li key={d.day}>
                  <Link
                    href={`/learn?day=${d.day}`}
                    title={`Day ${d.day} · ${d.topics.join(", ")} · ${d.started}/${d.total} started`}
                    aria-label={`Day ${d.day}, ${d.started} of ${d.total} started`}
                    className={cn(
                      "group relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-xl border text-sm font-semibold transition-colors",
                      done ? "border-success bg-success text-white" : current ? "border-accent bg-accent-soft text-accent-ink" : "border-line bg-surface text-muted hover:bg-surface-2",
                    )}
                  >
                    {done ? <Check className="size-5" strokeWidth={2.5} /> : <span className="num">{d.day}</span>}
                    {!done && pct > 0 && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-line"><span className="block h-full bg-accent" style={{ width: `${pct}%` }} /></span>}
                  </Link>
                </li>
              );
            })}
          </ol>
          {curDay && (
            <p className="mt-4 text-sm text-muted">
              Next: <Link href={`/learn?day=${curDay.day}`} className="font-medium text-fg underline underline-offset-4">Day {curDay.day}</Link> · {curDay.topics.slice(0, 2).join(" · ")} · <span className="num">{curDay.started}/{curDay.total}</span> started
            </p>
          )}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[20px] border border-line bg-tint p-6" aria-labelledby="goal-h">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="goal-h" className="text-xl font-semibold">Today&apos;s goal</h2>
            <Button variant="ghost" size="sm" onClick={() => setGoals(true)}><Target className="size-4" />Edit</Button>
          </div>
          <div className="space-y-5">
            {([["New words", today.learned, dailyNewGoal], ["Reviews", today.reviews, dailyReviewGoal]] as const).map(([label, v, max]) => {
              const met = max > 0 && v >= max;
              return (
                <div key={label} className="flex items-center gap-3">
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", met ? "bg-success text-white" : "bg-surface text-subtle ring-1 ring-line-strong")}>
                    {met && <Check className="size-4" strokeWidth={2.5} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-baseline justify-between text-sm">
                      <span className="font-medium">{label}</span>
                      <span className="num text-muted">{v} / {max}</span>
                    </div>
                    <Progress value={v} max={max} label={`${label} goal`} className="bg-surface ring-1 ring-line" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Needs more practice</h2>
          {practice.length === 0 ? (
            <p className="text-sm text-muted">Nothing flagged yet. Words show up here after failed reviews or sentences marked “needs improvement”.</p>
          ) : (
            <ul className="divide-y divide-line">
              {practice.map(({ item, reason }) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0"><p className="truncate text-base font-semibold leading-tight">{item.term}</p><p className="text-xs text-subtle">{reason}</p></div>
                  <LinkButton href={`/practice?word=${item.id}`} size="sm">Practise</LinkButton>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 text-xl font-semibold">Recent activity</h2>
          {recent.length === 0 ? (
            <p className="text-sm text-muted">No activity yet. Learn a word or review a card and it will appear here.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                  <span>{describe(a, app.items)}</span>
                  <span className="shrink-0 text-xs text-subtle">{formatRelative(a.at, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <GoalsDialog open={goals} onClose={() => setGoals(false)} />
      <DailyAddDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
