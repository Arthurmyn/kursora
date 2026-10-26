"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookText, Flame, Sparkles, Target } from "lucide-react";
import { formatRelative } from "@/lib/dates";
import { currentPlanDay, planDays } from "@/lib/plan";
import { dueItems, needsPractice, statusCounts, streaks, todayCounts } from "@/lib/stats";
import type { Activity, AppData } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { GoalsDialog } from "@/components/goals-dialog";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Progress } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

function describe(a: Activity, items: AppData["items"]): string {
  const term = items.find((i) => i.id === a.itemId)?.term;
  switch (a.kind) {
    case "learned": return `Learned “${term ?? "a word"}”`;
    case "review": return `Reviewed “${term ?? "a word"}” · ${a.rating === "again" ? "Again" : a.rating === "hard" ? "Hard" : "Easy"}`;
    case "sentence": return `Saved a sentence for “${term ?? "a word"}”`;
    case "session": return `Finished a ${a.detail === "review" ? "review" : "flashcard"} session (${a.count} cards)`;
    case "import": return `Imported ${a.count} ${a.count === 1 ? "entry" : "entries"}${a.detail ? ` from ${a.detail}` : ""}`;
  }
}

export default function Dashboard() {
  const app = useApp();
  const [goals, setGoals] = useState(false);
  const now = new Date();
  const due = dueItems(app, now);
  const counts = statusCounts(app);
  const today = todayCounts(app, now);
  const { current: streak } = streaks(app.activity, now);
  const practice = needsPractice(app);
  const recent = [...app.activity].reverse().slice(0, 7);
  const { dailyNewGoal, dailyReviewGoal } = app.settings;
  const days = planDays(app);
  const curDay = currentPlanDay(days);

  if (app.items.length === 0) {
    return (
      <>
        <PageHeader title="Welcome" description="Build your IELTS vocabulary one word at a time. Everything stays in this browser." />
        <EmptyState
          icon={<BookText />}
          title="Start with some vocabulary"
          description="Load the small built-in sample set to explore the app, or bring in your own words."
          actions={
            <>
              <Button variant="primary" onClick={() => { actions.loadSamples(); toast("Sample vocabulary loaded"); }}><Sparkles className="size-4" />Load sample set</Button>
              <LinkButton href="/library/import">Import PDF or CSV</LinkButton>
              <LinkButton href="/library">Add manually</LinkButton>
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
  if (curDay && (today.learned < dailyNewGoal || due.length === 0)) { href = `/learn?day=${curDay.day}`; hint = `Day ${curDay.day} of your plan · ${curDay.started}/${curDay.total} words started`; }
  else if (today.learned < dailyNewGoal && newLeft > 0) { href = "/learn"; hint = `Next: learn new words (${today.learned}/${dailyNewGoal} today)`; }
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
      <PageHeader
        title="Today"
        description={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        actions={
          <div className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-2 text-sm" title="Days in a row with study activity">
            <Flame className={streak > 0 ? "size-4 text-warn" : "size-4 text-subtle"} />
            <span className="num font-semibold">{streak}</span><span className="text-muted">day streak</span>
          </div>
        }
      />

      <Link href={href} className="group rise mb-8 flex items-center justify-between gap-4 rounded-2xl bg-accent px-6 py-5 text-accent-fg transition-colors hover:bg-accent-hover sm:px-8 sm:py-6">
        <div>
          <p className="font-serif text-2xl font-semibold sm:text-3xl">Continue Learning</p>
          <p className="mt-0.5 text-sm opacity-85">{hint}</p>
        </div>
        <ArrowRight className="size-6 shrink-0 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-1" />
      </Link>

      <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-surface px-5 py-4">
            <dd className="num font-serif text-3xl font-semibold">{s.value}</dd>
            <dt className="text-[13px] text-muted">{s.label}</dt>
          </div>
        ))}
      </dl>

      {days.length > 0 && (
        <Card className="mb-6 p-6">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-xl font-semibold">{days.length}-day plan</h2>
            <span className="num text-sm text-muted">{days.reduce((a, d) => a + d.started, 0)} / {days.reduce((a, d) => a + d.total, 0)} words started</span>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {days.map((d) => {
              const done = d.started >= d.total;
              return (
                <li key={d.day}>
                  <Link href={`/learn?day=${d.day}`} className={`block h-full rounded-xl border p-3 transition-colors hover:bg-surface-2 ${curDay?.day === d.day ? "border-accent" : "border-line"}`} title={d.topics.join(", ")}>
                    <p className="flex items-center justify-between text-sm font-medium">Day {d.day}{done && <span className="text-xs text-accent-ink">Done</span>}{curDay?.day === d.day && <span className="text-xs text-accent-ink">Next</span>}</p>
                    <p className="num mb-2 mt-0.5 text-xs text-muted">{d.started}/{d.total}</p>
                    <Progress value={d.started} max={d.total} label={`Day ${d.day} words started`} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Daily goals</h2>
            <Button variant="ghost" size="sm" onClick={() => setGoals(true)}><Target className="size-4" />Edit</Button>
          </div>
          <div className="space-y-5">
            {([["New words", today.learned, dailyNewGoal], ["Reviews", today.reviews, dailyReviewGoal]] as const).map(([label, v, max]) => (
              <div key={label}>
                <div className="mb-2 flex items-baseline justify-between text-sm">
                  <span>{label}</span>
                  <span className="num text-muted">{v} / {max}{max > 0 && v >= max ? " · done" : ""}</span>
                </div>
                <Progress value={v} max={max} label={`${label} goal`} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 font-serif text-xl font-semibold">Needs more practice</h2>
          {practice.length === 0 ? (
            <p className="text-sm text-muted">Nothing flagged yet. Words show up here after failed reviews or sentences marked “needs improvement”.</p>
          ) : (
            <ul className="divide-y divide-line">
              {practice.map(({ item, reason }) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0"><p className="truncate font-serif text-lg font-semibold leading-tight">{item.term}</p><p className="text-xs text-subtle">{reason}</p></div>
                  <LinkButton href={`/practice?word=${item.id}`} size="sm">Practise</LinkButton>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 font-serif text-xl font-semibold">Recent activity</h2>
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
    </>
  );
}
