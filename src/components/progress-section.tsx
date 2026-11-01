"use client";

import { useState } from "react";
import { ChartNoAxesColumn } from "lucide-react";
import { STATUSES } from "@/lib/constants";
import { dayKey, lastNDays, shortDay } from "@/lib/dates";
import { countByDay, learnedByDay, statusCounts, streaks, topicProgress } from "@/lib/stats";
import { useApp } from "@/hooks/use-app";
import { BarChart } from "@/components/charts/bar-chart";
import { Card, EmptyState, Progress, Segmented } from "@/components/ui/misc";
import { cn } from "@/lib/cn";

const SEG: Record<string, string> = { new: "bg-line-strong", learning: "bg-warn", review: "bg-accent/55", mastered: "bg-accent" };

export function ProgressSection() {
  const app = useApp();
  const [range, setRange] = useState<"7" | "30">("7");
  const n = Number(range);
  const days = lastNDays(n);
  const counts = statusCounts(app);
  const total = app.items.length;
  const learnedMap = learnedByDay(app);
  const reviewMap = countByDay(app.activity, "review");
  const sessionMap = countByDay(app.activity, "session");
  const { current, longest } = streaks(app.activity);
  const topics = topicProgress(app);

  const learnedSeries = days.map((d) => ({ label: shortDay(d), value: learnedMap.get(d) ?? 0 }));
  const reviewSeries = days.map((d) => ({ label: shortDay(d), value: reviewMap.get(d) ?? 0 }));
  const sum = (s: { value: number }[]) => s.reduce((a, b) => a + b.value, 0);
  const sessions = days.reduce((a, d) => a + (sessionMap.get(d) ?? 0), 0);
  const { dailyNewGoal, dailyReviewGoal } = app.settings;
  const goalDays = days.filter((d) => (dailyNewGoal === 0 || (learnedMap.get(d) ?? 0) >= dailyNewGoal) && (dailyReviewGoal === 0 || (reviewMap.get(d) ?? 0) >= dailyReviewGoal) && (dailyNewGoal > 0 || dailyReviewGoal > 0)).length;
  const hasActivity = app.activity.length > 0;

  if (total === 0) {
    return (<section aria-labelledby="progress-h" className="mt-10"><h2 id="progress-h" className="mb-4 text-xl font-semibold tracking-[-0.02em]">Progress</h2><EmptyState icon={<ChartNoAxesColumn />} title="No data yet" description="Add vocabulary and start studying. Progress is calculated from your own activity only." /></section>);
  }

  return (
    <section aria-labelledby="progress-h" className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 id="progress-h" className="text-xl font-semibold tracking-[-0.02em]">Progress</h2>
        <Segmented label="Range" value={range} onChange={setRange} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} />
      </div>

      <Card className="mb-6 p-6">
        <h2 className="mb-4 text-xl font-semibold">Vocabulary by status</h2>
        <div className="flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={STATUSES.map((s) => `${counts[s.value]} ${s.label}`).join(", ")}>
          {STATUSES.map((s) => counts[s.value] > 0 && <div key={s.value} className={cn("h-full", SEG[s.value])} style={{ width: `${(counts[s.value] / total) * 100}%` }} />)}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STATUSES.map((s) => (
            <div key={s.value}>
              <dt className="flex items-center gap-2 text-[13px] text-muted"><span className={cn("size-2.5 rounded-full", SEG[s.value])} />{s.label}</dt>
              <dd className="num text-3xl font-semibold">{counts[s.value]}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl font-semibold">Words learned</h2><span className="num text-sm text-muted">{sum(learnedSeries)} in {n} days</span></div>
          <BarChart data={learnedSeries} unit="words" />
        </Card>
        <Card className="p-6">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl font-semibold">Reviews</h2><span className="num text-sm text-muted">{sum(reviewSeries)} in {n} days</span></div>
          <BarChart data={reviewSeries} unit="reviews" />
        </Card>
      </div>
      {!hasActivity && <p className="mb-6 text-sm text-muted">No study activity has been recorded yet, so the charts are empty.</p>}

      <div className="mb-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Review sessions", value: sessions, note: `last ${n} days` },
          { label: "Daily goals met", value: `${goalDays}/${n}`, note: "against current goals" },
          { label: "Current streak", value: current, note: "days" },
          { label: "Longest streak", value: longest, note: "days" },
        ].map((s) => (
          <Card key={s.label} className="p-5"><p className="text-[13px] text-muted">{s.label}</p><p className="num text-3xl font-semibold">{s.value}</p><p className="text-xs text-subtle">{s.note}</p></Card>
        ))}
      </div>

      <Card className="p-6">
        <h2 className="mb-5 text-xl font-semibold">Progress by topic</h2>
        <ul className="space-y-4">
          {topics.map((t) => (
            <li key={t.topic}>
              <div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="font-medium">{t.topic}</span><span className="num text-muted">{t.started}/{t.total} started · {t.mastered} mastered</span></div>
              <Progress value={t.started} max={t.total} label={`${t.topic} started`} />
            </li>
          ))}
        </ul>
      </Card>
      <p className="mt-4 text-xs text-subtle">Today is {dayKey()}. Learned-per-day counts use the date each word was first studied.</p>
    </section>
  );
}
