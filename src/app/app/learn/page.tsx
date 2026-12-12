"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BookOpenCheck, Check, ChevronLeft, ChevronRight, Eye, EyeOff, PartyPopper, Plus, RotateCcw, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { LEVELS } from "@/lib/constants";
import { currentPlanDay, planDays } from "@/lib/plan";
import { allTopics, statusOf, todayCounts } from "@/lib/stats";
import type { Sentence } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Badge, StatusBadge, TypeBadge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { Card, EmptyState, Kbd, PageHeader, Segmented } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { SentenceList } from "@/components/study/sentence-list";
import { SentenceWriter } from "@/components/study/sentence-writer";
import { DailyAddDialog } from "@/components/vocab/daily-add";
import { SpeakButton } from "@/components/vocab/speak-button";
import { SynonymEditor } from "@/components/vocab/synonym-editor";
import { TermHighlight } from "@/components/vocab/term-highlight";

export default function LearnPage() {
  const app = useApp();
  const router = useRouter();
  const search = useSearchParams();
  const wordParam = search.get("word");
  const dayParam = search.get("day");
  const days = useMemo(() => planDays(app), [app]);
  // Resolved once on arrival so the queue does not jump when a day is finished.
  const [day, setDay] = useState(() => dayParam ?? (wordParam ? "" : String(currentPlanDay(days)?.day ?? "")));
  const [scope, setScope] = useState<"new" | "all">("new");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("");
  const [coreOnly, setCoreOnly] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [rebuild, setRebuild] = useState(0);
  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState<boolean | null>(null);
  const [editing, setEditing] = useState<Sentence | null>(null);

  // The queue is built when filters change, not on every progress update,
  // so a word stays on screen after you mark it learned.
  const queue = useMemo(() => {
    const ids = app.items
      .filter((i) => (!day || i.day === Number(day)) && (!topic || i.topic === topic) && (!level || i.level === level) && (!coreOnly || !i.day || i.core === true) && (!mineOnly || i.origin === "manual") && (scope === "all" || statusOf(app, i.id) === "new"))
      .map((i) => i.id);
    if (wordParam && app.items.some((i) => i.id === wordParam) && !ids.includes(wordParam)) ids.unshift(wordParam);
    return ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, day, topic, level, coreOnly, mineOnly, rebuild, wordParam, app.items.length]);

  const startIndex = wordParam ? Math.max(0, queue.indexOf(wordParam)) : 0;
  const [prevKey, setPrevKey] = useState("");
  const key = `${scope}|${day}|${topic}|${level}|${coreOnly}|${mineOnly}|${rebuild}|${wordParam}`;
  if (key !== prevKey) {
    setPrevKey(key);
    setIndex(startIndex);
  }

  const item = app.items.find((i) => i.id === queue[Math.min(index, queue.length - 1)]);
  const p = item ? app.progress[item.id] : undefined;
  const status = item ? statusOf(app, item.id) : "new";
  const showRu = reveal ?? app.settings.showTranslation;
  const today = useMemo(() => todayCounts(app).learned, [app]);
  const sentences = item ? app.sentences.filter((s) => s.itemId === item.id) : [];

  const go = (delta: number) => {
    setIndex((i) => Math.max(0, Math.min(queue.length - 1, i + delta)));
    setReveal(null);
    setEditing(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, dialog[open]") || e.metaKey || e.ctrlKey) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key.toLowerCase() === "t") setReveal((r) => !(r ?? app.settings.showTranslation));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const learned = () => {
    if (!item) return;
    actions.markLearned(item.id);
    toast("Marked as learned. First review in 3 hours.");
  };

  const addButton = <Button variant="primary" onClick={() => setAddOpen(true)}><Plus className="size-4" />Add words</Button>;

  const filters = (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <Segmented label="Words to show" value={scope} onChange={(v) => { setScope(v); if (wordParam || dayParam) router.replace("/app/learn"); }} options={[{ value: "new", label: "New words" }, { value: "all", label: "All words" }]} />
      {days.length > 0 && (
        <div className="w-52">
          <Select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Plan day">
            <option value="">All days</option>
            {days.map((d) => <option key={d.day} value={d.day}>Day {d.day} · {d.started}/{d.total} started</option>)}
          </Select>
        </div>
      )}
      <div className="w-40"><Select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic"><option value="">All topics</option>{allTopics(app).map((t) => <option key={t}>{t}</option>)}</Select></div>
      {days.length > 0 && <Button onClick={() => setCoreOnly((v) => !v)} aria-pressed={coreOnly} title="Hide the collocation patterns built around each term" className={cn(coreOnly && "border-accent bg-accent-soft text-accent-ink")}>Main terms only</Button>}
      <Button onClick={() => setMineOnly((v) => !v)} aria-pressed={mineOnly} title="Only words you added yourself" className={cn(mineOnly && "border-accent bg-accent-soft text-accent-ink")}>My words</Button>
      <div className="w-32"><Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level"><option value="">All levels</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</Select></div>
    </div>
  );

  if (app.items.length === 0) {
    return (
      <>
        <PageHeader title="Learn" actions={addButton} />
        <EmptyState icon={<BookOpenCheck />} title="Nothing to learn yet" description="Add some vocabulary first." actions={<LinkButton href="/app/library">Open library</LinkButton>} />
        <DailyAddDialog open={addOpen} onClose={() => setAddOpen(false)} />
      </>
    );
  }

  const goalMet = today >= app.settings.dailyNewGoal && app.settings.dailyNewGoal > 0;

  return (
    <>
      <PageHeader title="Learn" description="One word at a time: read it, understand it, then use it in a sentence of your own." actions={addButton} />
      {filters}

      {!item ? (
        <EmptyState
          icon={<PartyPopper />}
          title={scope === "new" ? (day ? `Day ${day} is fully started` : "No new words left here") : "No words match these filters"}
          description={scope === "new" ? "Every word in this selection has been started. Pick another day, review with flashcards, or show all words." : "Try a different day, topic or level."}
          actions={<><LinkButton href="/app/review" variant="primary">Go to review</LinkButton><Button onClick={() => setScope("all")}>Show all words</Button></>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Word list, like a course outline */}
          <aside className="hidden lg:block">
            <div className="sticky top-4 flex max-h-[calc(100dvh-2rem)] flex-col rounded-[20px] border border-line bg-surface">
              <div className="flex items-start justify-between gap-2 px-5 pb-3 pt-5">
                <div>
                  <h2 className="text-lg font-semibold leading-tight">{day ? `Day ${day}` : "All words"}</h2>
                  <p className="num mt-0.5 text-[13px] text-muted">{queue.length} {queue.length === 1 ? "word" : "words"}</p>
                </div>
                {scope === "new" && <Button variant="ghost" size="icon" onClick={() => setRebuild((n) => n + 1)} aria-label="Refresh list" title="Refresh list"><RotateCcw className="size-4" /></Button>}
              </div>
              <div className="mx-4 mb-3 flex items-center gap-3 rounded-xl border border-line bg-tint px-4 py-2.5 text-sm">
                <span className="font-medium">Today&apos;s goal</span>
                <span className="num text-muted">{Math.min(today, app.settings.dailyNewGoal)}/{app.settings.dailyNewGoal} words</span>
                {goalMet && <Check className="ml-auto size-4 text-success" strokeWidth={2.5} />}
              </div>
              <ul className="min-h-0 flex-1 overflow-y-auto border-t border-line px-2 py-2" aria-label="Words in this list">
                {queue.map((id, n) => {
                  const w = app.items.find((x) => x.id === id);
                  if (!w) return null;
                  const st = statusOf(app, id);
                  const current = n === index;
                  return (
                    <li key={id}>
                      <button
                        ref={current ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                        onClick={() => { setIndex(n); setReveal(null); setEditing(null); }}
                        aria-current={current ? "true" : undefined}
                        className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", current ? "bg-accent-soft" : "hover:bg-surface-2")}
                      >
                        <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", st !== "new" ? "bg-success text-white" : "bg-surface-2 ring-1 ring-line-strong")}>
                          {st !== "new" && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{w.term}</span>
                          <span className="block truncate text-xs text-muted">{w.translation}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>

          <div className="min-w-0 space-y-6">
            <Card className="rise p-6 sm:p-10" key={item.id}>
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <TypeBadge type={item.type} />
                {item.pos && <Badge>{item.pos}</Badge>}
                {item.level && <Badge tone="accent">{item.level}</Badge>}
                <Badge>{item.topic}</Badge>
                {item.day && <Badge tone="accent">Day {item.day}</Badge>}
                <span className="ml-auto flex items-center gap-1">
                  <StatusBadge status={status} />
                  <Button variant="ghost" size="icon" onClick={() => actions.toggleFavorite(item.id)} aria-pressed={item.favorite} aria-label={item.favorite ? "Remove from favourites" : "Add to favourites"}>
                    <Star className={cn("size-[18px]", item.favorite && "fill-warn text-warn")} />
                  </Button>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3">
                <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-6xl">{item.term}</h2>
                <SpeakButton text={item.term} />
              </div>
              {item.ipa && <p className="ipa mt-2 text-lg text-muted">{item.ipa}</p>}

              <div className="mt-6 min-h-14">
                {showRu ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-2xl font-medium tracking-[-0.02em] text-accent-ink sm:text-3xl">{item.translation}</p>
                    <Button variant="ghost" size="sm" onClick={() => setReveal(false)}><EyeOff className="size-4" />Hide</Button>
                  </div>
                ) : (
                  <Button onClick={() => setReveal(true)}><Eye className="size-4" />Show translation <Kbd>T</Kbd></Button>
                )}
              </div>

              {item.definition && <p className="mt-5 text-base text-muted">{item.definition}</p>}

              {item.example ? (
                <figure className="mt-6 rounded-2xl bg-surface-2 p-5 sm:p-6">
                  <blockquote className="text-xl leading-relaxed tracking-[-0.01em]"><TermHighlight text={item.example} term={item.term} /></blockquote>
                  {showRu && item.exampleTranslation && <figcaption className="mt-2 text-sm text-muted">{item.exampleTranslation}</figcaption>}
                </figure>
              ) : (
                <p className="mt-6 rounded-xl border border-dashed border-line-strong p-4 text-sm text-subtle">No example sentence stored for this entry. You can add one by editing it in the library.</p>
              )}

              <SynonymEditor key={item.id} item={item} />

              {(item.collocations.length > 0 || item.antonyms.length > 0) && (
                <dl className="mt-6 space-y-3 text-sm">
                  {([["Collocations", item.collocations], ["Antonyms", item.antonyms]] as const).map(([label, list]) =>
                    list.length ? (
                      <div key={label} className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
                        <dt className="w-24 shrink-0 text-[13px] text-subtle">{label}</dt>
                        <dd className="flex flex-wrap gap-1.5">{list.map((c) => <span key={c} className="rounded-lg border border-line px-2.5 py-0.5">{c}</span>)}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
              )}
              {item.notes && <p className="mt-5 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn"><strong className="font-semibold">Note: </strong>{item.notes}</p>}
            </Card>

            {/* Action bar */}
            <div className="flex flex-wrap items-center gap-3">
              {status === "new" ? (
                <Button variant="primary" size="lg" onClick={learned}><Check className="size-4" />Mark as learned</Button>
              ) : (
                <span className="inline-flex items-center gap-2 font-medium text-success"><Check className="size-5" strokeWidth={2.5} />Learned</span>
              )}
              {status !== "new" && status !== "mastered" && p && p.successes === 0 && p.failures === 0 && (
                <Button variant="ghost" size="sm" onClick={() => actions.undoLearned(item.id)}><RotateCcw className="size-4" />Undo</Button>
              )}
              <span className="num ml-auto hidden text-sm text-muted sm:inline">{Math.min(index + 1, queue.length)} of {queue.length}</span>
              <Button onClick={() => go(-1)} disabled={index <= 0} aria-label="Previous word"><ChevronLeft className="size-4" />Previous</Button>
              <Button variant="primary" onClick={() => go(1)} disabled={index >= queue.length - 1}>Go to next item<ChevronRight className="size-4" /></Button>
            </div>
            <p className="-mt-3 text-xs text-subtle">Learned means you have studied the word. Mastery comes only from successful reviews over time. <Kbd>←</Kbd> <Kbd>→</Kbd> move between words.</p>

            <Card className="space-y-6 p-6 sm:p-8">
              <SentenceWriter key={`${item.id}-${editing?.id ?? "new"}`} item={item} editing={editing} onSaved={() => setEditing(null)} onCancelEdit={() => setEditing(null)} />
              <SentenceList sentences={sentences} onEdit={setEditing} />
            </Card>
          </div>
        </div>
      )}
      <DailyAddDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </>
  );
}
