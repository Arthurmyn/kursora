"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Target } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import {
  SKILLS, currentBand, daysUntil, defaultProfile, overallCurrent, targetFor, testBands, weakSpots, weeklyPlan, wordsPerDay, type BandSource,
} from "@/lib/profile";
import { statusCounts } from "@/lib/stats";
import { DRILL_KINDS } from "@/lib/listening-drills";
import type { Profile, SkillKey } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { BandChart } from "@/components/charts/band-chart";
import { Button, LinkButton } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/fields";
import { Card, PageHeader } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

const BANDS = Array.from({ length: 11 }, (_, i) => 4 + i * 0.5);
const SOURCE: Record<BandSource, string> = { tests: "from your tests", manual: "entered by you", none: "no data yet" };

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-xl font-semibold tracking-[-0.02em]">{children}</h2>;
}

export default function ProfilePage() {
  const app = useApp();
  const p = app.settings.profile ?? defaultProfile();
  const save = (patch: Partial<Profile>) => actions.updateSettings({ profile: { ...p, ...patch } });

  const left = daysUntil(p.examDate);
  const counts = statusCounts(app);
  const perDay = wordsPerDay(counts.new, left);
  const overall = overallCurrent(app);
  const plan = useMemo(() => weeklyPlan(app), [app]);
  const weak = useMemo(() => weakSpots(app.practice), [app]);

  const mistakes = useMemo(() => {
    const fromTests = app.attempts.flatMap((a) => a.review.filter((r) => !r.ok && r.key).map((r) => ({ at: a.finishedAt, where: `${a.testTitle} · Q${r.n}`, user: r.user, key: r.key })));
    const fromPractice = app.practice.flatMap((r) => r.items.filter((i) => !i.ok).map((i) => ({ at: r.at, where: r.kind === "level" ? `Level check · ${i.tag}` : `Drill · ${DRILL_KINDS.find((k) => k.value === i.tag)?.label ?? i.tag}`, user: i.user, key: i.key })));
    return [...fromTests, ...fromPractice].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 12);
  }, [app.attempts, app.practice]);

  const series = (["listening", "reading"] as const).map((k, i) => ({
    label: SKILLS.find((s) => s.key === k)!.label,
    color: i === 0 ? "var(--accent)" : "var(--warn)",
    points: testBands(app, k),
  })).filter((s) => s.points.length > 0);

  const setManual = (k: SkillKey, v: string) => {
    const manual = { ...p.manual };
    if (v) manual[k] = { band: Number(v), at: new Date().toISOString() };
    else delete manual[k];
    save({ manual });
  };
  const setTarget = (k: SkillKey, v: string) => {
    const targets = { ...p.targets };
    if (v) targets[k] = Number(v);
    else delete targets[k];
    save({ targets });
  };
  const weakKinds = weak.filter((w) => w.kind === "drill").slice(0, 3).map((w) => w.tag);

  return (
    <>
      <PageHeader title={p.name ? `Hi, ${p.name}` : "Profile"} description="Your goal, where you are now and what to do next. Everything here is calculated from your own results." />

      <Card className="mb-6 p-6">
        <H>Your goal</H>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Name" htmlFor="p-name"><Input id="p-name" defaultValue={p.name} onBlur={(e) => e.target.value !== p.name && save({ name: e.target.value.trim() })} /></Field>
          <Field label="Target band (overall)" htmlFor="p-target">
            <Select id="p-target" value={String(p.target)} onChange={(e) => save({ target: Number(e.target.value) })}>
              {BANDS.map((b) => <option key={b} value={b}>{b.toFixed(1)}</option>)}
            </Select>
          </Field>
          <Field label="Exam date" htmlFor="p-date" hint={left === null ? undefined : left >= 0 ? `${left} days to go` : "This date has passed"}>
            <Input id="p-date" type="date" value={p.examDate} onChange={(e) => save({ examDate: e.target.value })} />
          </Field>
          <Field label="Exam type" htmlFor="p-type">
            <Select id="p-type" value={p.examType} onChange={(e) => save({ examType: e.target.value as Profile["examType"] })}>
              <option value="academic">Academic</option>
              <option value="general">General Training</option>
            </Select>
          </Field>
        </div>
        <details className="mt-5">
          <summary className="cursor-pointer text-sm font-medium text-muted hover:text-fg">Targets per section and why you are taking the exam</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SKILLS.map((s) => (
              <Field key={s.key} label={s.label} htmlFor={`t-${s.key}`}>
                <Select id={`t-${s.key}`} value={p.targets[s.key] ? String(p.targets[s.key]) : ""} onChange={(e) => setTarget(s.key, e.target.value)}>
                  <option value="">Same as overall</option>
                  {BANDS.map((b) => <option key={b} value={b}>{b.toFixed(1)}</option>)}
                </Select>
              </Field>
            ))}
          </div>
          <Field label="Reason (for example: university, visa)" htmlFor="p-reason" className="mt-4 max-w-md"><Input id="p-reason" defaultValue={p.reason} onBlur={(e) => e.target.value !== p.reason && save({ reason: e.target.value.trim() })} /></Field>
        </details>
      </Card>

      <Card className="mb-6 p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <H>Where you are now</H>
          <p className="num text-sm text-muted">
            Overall {overall.band !== null ? overall.band.toFixed(1) : "—"} → {p.target.toFixed(1)}
            {overall.fromLevelCheck && " (level check estimate)"}
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {SKILLS.map((s) => {
            const cur = currentBand(app, s.key);
            const tgt = targetFor(p, s.key);
            const gap = cur.band === null ? null : Math.max(0, tgt - cur.band);
            const auto = s.key === "listening" || s.key === "reading";
            return (
              <li key={s.key} className="rounded-2xl border border-line p-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-medium">{s.label}</span>
                  <span className="text-[13px] text-subtle">{SOURCE[cur.source]}{cur.at ? ` · ${formatDate(cur.at)}` : ""}</span>
                </div>
                <p className="num mt-1 text-3xl font-semibold tracking-[-0.03em]">
                  {cur.band !== null ? cur.band.toFixed(1) : "—"}<span className="text-lg text-muted"> / {tgt.toFixed(1)}</span>
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <div className={cn("h-full rounded-full", gap === 0 ? "bg-success" : "bg-accent")} style={{ width: `${cur.band === null ? 0 : Math.min(100, (cur.band / tgt) * 100)}%` }} />
                </div>
                <p className="mt-1.5 text-[13px] text-muted">{gap === null ? (auto ? "Take a test to measure it." : "Enter a band below, or record yourself.") : gap === 0 ? "Target reached" : `${gap.toFixed(1)} to go`}</p>
                <div className="mt-3 max-w-[200px]">
                  <Select aria-label={`Enter ${s.label} band by hand`} value={p.manual[s.key] ? String(p.manual[s.key]!.band) : ""} onChange={(e) => setManual(s.key, e.target.value)}>
                    <option value="">Enter band by hand</option>
                    {BANDS.map((b) => <option key={b} value={b}>{b.toFixed(1)}</option>)}
                  </Select>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-surface-2 p-4">
          <Target className="size-5 text-accent" />
          <p className="min-w-0 flex-1 text-sm">
            {p.level ? <><strong>Level check:</strong> ≈ {p.level.band.toFixed(1)} ({p.level.cefr}), {formatDate(p.level.at)}. It is a rough guide to grammar and vocabulary only.</> : <><strong>Not sure where you are?</strong> A 24-question level check gives a starting estimate in about 10 minutes.</>}
          </p>
          <LinkButton href="/profile/level-check" size="sm">{p.level ? "Retake" : "Take the level check"}</LinkButton>
        </div>
      </Card>

      {series.length > 0 && (
        <Card className="mb-6 p-6">
          <H>Progress over time</H>
          <BandChart series={series} target={p.target} />
        </Card>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <H>Plan for this week</H>
          <ul className="space-y-3">
            {plan.map((s) => (
              <li key={s.skill} className="flex flex-wrap items-baseline gap-x-3">
                <span className="w-24 font-medium">{SKILLS.find((x) => x.key === s.skill)!.label}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {s.sessions.map((x) => <Link key={x.text} href={x.href} className="border-b border-line-strong hover:border-fg">{x.text}</Link>)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13px] text-subtle">Bigger gaps get more sessions. With no result yet, a section counts as a medium gap.</p>
        </Card>

        <Card className="p-6">
          <H>Vocabulary pace</H>
          {perDay !== null ? (
            <>
              <p className="text-sm text-muted"><span className="num text-3xl font-semibold text-fg">{perDay}</span> new words a day</p>
              <p className="mt-2 text-sm text-muted">to start the {counts.new} words you have not begun before the exam ({left} days). Your daily goal is {app.settings.dailyNewGoal}.</p>
              {perDay !== app.settings.dailyNewGoal && <Button className="mt-4" size="sm" onClick={() => { actions.updateSettings({ dailyNewGoal: Math.min(500, perDay) }); toast(`Daily goal set to ${perDay}`); }}>Use {perDay} as my daily goal</Button>}
            </>
          ) : (
            <p className="text-sm text-muted">{counts.new === 0 ? "Every word has been started." : "Set an exam date to see how many new words a day you need."}</p>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <H>Mistakes to work on</H>
          {weakKinds.length > 0 && <LinkButton href={`/listening/training?kinds=${weakKinds.join(",")}`} size="sm" variant="primary">Drill my weak topics<ArrowRight className="size-4" /></LinkButton>}
        </div>
        {weak.length > 0 && (
          <ul className="mb-5 flex flex-wrap gap-2">
            {weak.slice(0, 6).map((w) => (
              <li key={`${w.kind}${w.tag}`} className="rounded-full border border-line px-3 py-1 text-[13px]">
                {w.kind === "drill" ? DRILL_KINDS.find((k) => k.value === w.tag)?.label ?? w.tag : w.tag}
                <span className="num ml-2 text-danger">{w.wrong}/{w.total} wrong</span>
              </li>
            ))}
          </ul>
        )}
        {mistakes.length === 0 ? (
          <p className="text-sm text-muted">No mistakes recorded yet. Finish a Reading test, a listening drill or the level check and every wrong answer is kept here.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {mistakes.map((m, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
                <span className="w-full text-muted sm:w-64">{m.where}</span>
                <span className="text-danger line-through">{m.user || "(empty)"}</span>
                <span className="font-medium text-success">{m.key}</span>
                <span className="ml-auto text-xs text-subtle">{formatDate(m.at)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-[13px] text-subtle">Third-party tests run in their own frame, so only their total score is saved, not each answer.</p>
      </Card>
    </>
  );
}
