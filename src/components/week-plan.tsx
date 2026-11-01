"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { weekPlan } from "@/lib/profile";
import { useApp } from "@/hooks/use-app";
import { LinkButton } from "@/components/ui/button";

/**
 * The week on the main screen. Listening goes with Speaking, Reading with Writing. A task is crossed
 * out only when the work has been done and recorded; there is no way to tick it by hand.
 */
export function WeekPlan() {
  const app = useApp();
  const days = useMemo(() => weekPlan(app), [app]);
  const today = days.find((d) => d.today);
  const left = today?.tasks.filter((t) => !t.done).length ?? 0;

  return (
    <section className="mb-10 rounded-[20px] border border-line bg-surface p-6" aria-labelledby="week-h">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="week-h" className="text-xl font-semibold tracking-[-0.02em]">Plan for this week</h2>
        <p className="text-sm text-muted">
          {left === 0 ? "Today is done." : `${left} to do today.`} Listening and Speaking go together, Reading and Writing go together.
        </p>
      </div>

      {today && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-accent-soft p-4">
          <p className="mr-auto text-sm font-medium text-accent-ink">Today, {today.weekday}</p>
          {today.tasks.map((t) =>
            t.done ? (
              <span key={t.skill} className="inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-muted line-through"><Check className="size-4 text-success" strokeWidth={2.5} />{t.label}</span>
            ) : (
              <LinkButton key={t.skill} href={t.href} variant="primary">{t.label}</LinkButton>
            ),
          )}
        </div>
      )}

      <ol className="grid gap-2 sm:grid-cols-7" aria-label="Week">
        {days.map((d) => (
          <li key={d.date} className={cn("rounded-xl border p-3", d.today ? "border-accent" : "border-line")}>
            <p className={cn("mb-2 text-[12px] font-medium uppercase tracking-[0.08em]", d.today ? "text-accent-ink" : "text-subtle")}>{d.weekday.slice(0, 3)}</p>
            <ul className="space-y-1">
              {d.tasks.map((t) => (
                <li key={t.skill} className="text-sm">
                  {t.done ? (
                    <span className="inline-flex items-center gap-1.5 text-muted line-through"><Check className="size-3.5 shrink-0 text-success" strokeWidth={2.5} />{t.label}</span>
                  ) : d.past ? (
                    <span className="text-subtle">{t.label}</span>
                  ) : (
                    <Link href={t.href} className="font-medium hover:underline">{t.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
