"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Clock, FileText, KeyRound, Play, RotateCcw, Search, Trash2, X } from "lucide-react";
import { formatBand, formatDuration } from "@/lib/tests/scoring";
import { readDraft } from "@/lib/tests/draft";
import { clearStarted, hasDraft, isStarted, notifyStarted, subscribeStarted } from "@/lib/tests/started";
import { SECTION_INFO, TESTS, describeTest } from "@/lib/tests/registry";
import { isEmbedded, isReading, isWriting, type Section, type TestAttempt, type TestDef } from "@/lib/tests/types";
import { actions, useApp } from "@/hooks/use-app";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/fields";
import { WarmupDialog } from "@/components/tests/warmup";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const hrefFor = (t: TestDef) => (isEmbedded(t) ? `/app/exam/embed?test=${encodeURIComponent(t.id)}` : `/app/exam/${t.section}?test=${encodeURIComponent(t.id)}`);
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

function scoreLabel(a: TestAttempt) {
  if (a.mock) {
    const p = [a.mock.listening && `L ${a.mock.listening.correct}`, a.mock.reading && `R ${a.mock.reading.correct}`, a.mock.writingBand !== null && `W ${a.mock.writingBand.toFixed(1)}`].filter(Boolean);
    return p.join(" · ");
  }
  if (a.essays) return a.essays.map((e) => `T${e.task} ${e.words}w`).join(" · ");
  return `${a.correct}/${a.total}`;
}

export function SectionPage({ section }: { section: Section }) {
  const app = useApp();
  const info = SECTION_INFO[section];
  const tests = TESTS[section];
  const attempts = app.attempts.filter((a) => a.section === section);
  const [open, setOpen] = useState<TestAttempt | null>(null);
  const [del, setDel] = useState<TestAttempt | null>(null);
  const [wrongOnly, setWrongOnly] = useState(false);
  const [q, setQ] = useState("");
  const [essay, setEssay] = useState<TestAttempt | null>(null);
  const [warm, setWarm] = useState<TestDef | null>(null);
  // Tests opened but not finished: a saved draft, or an embedded test that was opened and never saved.
  const startedKey = useSyncExternalStore(subscribeStarted, () => tests.filter((t) => isStarted(t.id)).map((t) => t.id).join("|"), () => "");
  const started = useMemo(() => new Set(startedKey ? startedKey.split("|") : []), [startedKey]);

  const bands = attempts.map((a) => a.band).filter((b): b is number => b !== null);
  const best = bands.length ? Math.max(...bands) : null;
  const avg = bands.length ? bands.reduce((a, b) => a + b, 0) / bands.length : null;

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = tests.filter((t) => !needle || `${t.title} ${describeTest(t)}`.toLowerCase().includes(needle));
    const rest = list.filter((t) => !started.has(t.id));
    const full = rest.filter((t) => !isEmbedded(t) || t.group === "full");
    const passages = rest.filter((t) => isEmbedded(t) && t.group === "passage");
    return [["In progress", list.filter((t) => started.has(t.id))], ["Full tests", full], ["Single passages", passages]] as [string, TestDef[]][];
  }, [tests, q, started]);

  const row = (t: TestDef) => {
    const mine = attempts.filter((a) => a.testId === t.id);
    const top = mine.map((a) => a.band).filter((b): b is number => b !== null);
    const draft = isReading(t) ? readDraft(t.id) : null;
    const minutes = isWriting(t) ? t.task1.minutes + t.task2.minutes : t.minutes;
    return (
      <li key={t.id}>
        <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-[-0.02em]">{t.title}</h3>
            <p className="mt-1 line-clamp-3 max-w-[72ch] text-[13px] leading-relaxed text-muted" title={describeTest(t)}>{describeTest(t)}</p>
            <p className="num mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-subtle">
              {minutes ? <span className="inline-flex items-center gap-1"><Clock className="size-3" />{minutes} min</span> : null}
              {isReading(t) && <span>{t.total} questions</span>}
              {isWriting(t) && <span>Task 1 + Task 2</span>}
              {mine.length > 0 && <span>{mine.length} {mine.length === 1 ? "attempt" : "attempts"}</span>}
              {top.length > 0 && <span>Best band {formatBand(Math.max(...top))}</span>}
              {draft && <Badge tone="warn">Unfinished</Badge>}
              {isEmbedded(t) && t.gated && <span className="inline-flex items-center gap-1" title="The author's own password screen appears first"><KeyRound className="size-3" />Author password</span>}
              {isEmbedded(t) && t.localOnly && <Badge tone="warn">Local only · {t.sizeMB} MB</Badge>}
            </p>
          </div>
          {/* A saved draft goes straight back in; an opened embedded test is reopened; a fresh start offers the warm-up first. */}
          {draft || hasDraft(t.id) ? (
            <LinkButton href={hrefFor(t)} variant="primary"><RotateCcw className="size-4" />Resume</LinkButton>
          ) : started.has(t.id) ? (
            <span className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => { clearStarted(t.id); notifyStarted(); }} aria-label={`Remove ${t.title} from in progress`} title="Remove from in progress"><X className="size-4" /></Button>
              <LinkButton href={hrefFor(t)} variant="primary"><Play className="size-4" />Continue</LinkButton>
            </span>
          ) : (
            <Button variant={mine.length ? "red" : "primary"} onClick={() => setWarm(t)}><Play className="size-4" />{mine.length ? "Again" : "Start"}</Button>
          )}
        </Card>
      </li>
    );
  };

  return (
    <>
      <PageHeader title={info.label} description={info.blurb} />

      <section aria-labelledby="pick-h" className="mb-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="pick-h" className="text-xl font-semibold">Choose a test</h2>
          {tests.length > 8 && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tests.length} tests…`} className="h-9 pl-9" aria-label="Search tests" />
            </div>
          )}
        </div>
        {tests.length === 0 ? (
          <EmptyState icon={<FileText />} title={`No ${info.label.toLowerCase()} tests yet`} description={info.empty} />
        ) : (
          <div className="space-y-8">
            {groups.map(([label, list]) =>
              list.length ? (
                <div key={label}>
                  {(label === "In progress" || groups.filter(([, l]) => l.length).length > 1) && <h3 className="mb-3 text-sm font-medium text-muted">{label} <span className="num text-subtle">({list.length})</span></h3>}
                  <ul className="space-y-2.5">{list.map(row)}</ul>
                </div>
              ) : null,
            )}
            {groups.every(([, l]) => l.length === 0) && <p className="text-sm text-muted">No tests match “{q}”.</p>}
          </div>
        )}
      </section>

      <section aria-labelledby="hist-h">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="hist-h" className="text-xl font-semibold">Your results</h2>
          {attempts.length > 0 && (
            <p className="num text-sm text-muted">
              {attempts.length} {attempts.length === 1 ? "attempt" : "attempts"} · best band {formatBand(best)} · average {avg === null ? "–" : avg.toFixed(1)}
            </p>
          )}
        </div>
        {attempts.length === 0 ? (
          <p className="rounded-[20px] border border-dashed border-line-strong px-6 py-10 text-center text-sm text-muted">
            Nothing here yet. After you finish a test and save the result, its score, band and the time you took are kept with the date.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-[20px] border border-line bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[13px] text-muted">
                  <th className="px-4 py-3 font-medium">Taken</th>
                  <th className="px-4 py-3 font-medium">Test</th>
                  <th className="px-4 py-3 font-medium">Time used</th>
                  <th className="px-4 py-3 font-medium">Score</th>
                  <th className="px-4 py-3 font-medium">Band</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id} className="border-b border-line last:border-b-0">
                    <td className="num whitespace-nowrap px-4 py-3">{when(a.startedAt)}</td>
                    <td className="px-4 py-3">
                      {a.testTitle}
                      {a.status === "timed-out" && <Badge tone="warn" className="ml-2">Time ran out</Badge>}
                      {a.note && <p className="mt-0.5 max-w-[34ch] truncate text-xs text-subtle" title={a.note}>{a.note}</p>}
                    </td>
                    <td className="num whitespace-nowrap px-4 py-3">{formatDuration(a.durationSec)}</td>
                    <td className="num px-4 py-3 font-semibold text-danger">{scoreLabel(a)}</td>
                    <td className="num px-4 py-3 font-semibold text-accent-ink">{formatBand(a.band)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {a.review.length > 0 && <Button size="sm" onClick={() => { setWrongOnly(false); setOpen(a); }}>Review</Button>}
                      {a.essays && a.essays.length > 0 && <Button size="sm" onClick={() => setEssay(a)}>Read</Button>}
                      <Button size="icon" variant="ghost" className="ml-1" onClick={() => setDel(a)} aria-label="Delete result"><Trash2 className="size-4" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-subtle">Band is an estimate from the standard conversion tables; real tests vary slightly.</p>
      </section>

      <Dialog open={!!open} onClose={() => setOpen(null)} title={open?.testTitle ?? ""} description={open ? `${when(open.startedAt)} · ${formatDuration(open.durationSec)} · ${open.correct}/${open.total} · band ${formatBand(open.band)}` : ""} wide>
        {open && (
          <>
            <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={wrongOnly} onChange={(e) => setWrongOnly(e.target.checked)} />Show only questions I missed</label>
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-line text-[13px] text-muted"><th className="py-2 pr-3 font-medium">Q</th><th className="py-2 pr-3 font-medium">Your answer</th><th className="py-2 pr-3 font-medium">Correct</th><th className="py-2 font-medium" /></tr></thead>
              <tbody>
                {open.review.filter((r) => !wrongOnly || !r.ok).map((r) => (
                  <tr key={r.n} className="border-b border-line last:border-b-0">
                    <td className="num py-2 pr-3">{r.n}</td>
                    <td className="py-2 pr-3">{r.user || <span className="text-subtle">(no answer)</span>}</td>
                    <td className="py-2 pr-3">{r.key}</td>
                    <td className={r.ok ? "py-2 font-medium text-success" : "py-2 font-medium text-danger"}>{r.ok ? "Correct" : "Missed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Dialog>
      <Dialog open={!!essay} onClose={() => setEssay(null)} title={essay?.testTitle ?? ""} description={essay ? `${when(essay.startedAt)} · ${formatDuration(essay.durationSec)}${essay.band !== null ? ` · self-assessed band ${formatBand(essay.band)}` : ""}` : ""} wide>
        {essay && (
          <div className="space-y-6">
            {essay.essays?.map((e) => (
              <section key={e.task}>
                <h3 className="mb-2 text-sm font-semibold">Task {e.task} <span className="num font-normal text-muted">· {e.words} words ({words(e.text)} counted)</span></h3>
                <p className="whitespace-pre-wrap rounded-xl bg-surface-2 p-4 text-[15px] leading-relaxed">{e.text || <span className="text-subtle">(empty)</span>}</p>
              </section>
            ))}
            {essay.note && <p className="text-sm text-muted">Note: {essay.note}</p>}
          </div>
        )}
      </Dialog>
      <WarmupDialog open={!!warm} section={section} href={warm ? hrefFor(warm) : "/app"} onClose={() => setWarm(null)} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger confirmLabel="Delete" title="Delete this result?" description="The score and answers for this attempt will be removed from your history." onConfirm={() => { if (del) { actions.deleteAttempt(del.id); toast("Result deleted"); } }} />
    </>
  );
}
