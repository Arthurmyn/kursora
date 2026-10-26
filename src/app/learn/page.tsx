"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BookOpenCheck, Check, ChevronLeft, ChevronRight, Eye, EyeOff, PartyPopper, Plus, RotateCcw, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { LEVELS } from "@/lib/constants";
import { currentPlanDay, planDays } from "@/lib/plan";
import { allTopics, statusOf } from "@/lib/stats";
import type { Sentence } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Badge, StatusBadge, TypeBadge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { Card, EmptyState, Kbd, PageHeader, Segmented } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { SentenceList } from "@/components/study/sentence-list";
import { SentenceWriter } from "@/components/study/sentence-writer";
import { SpeakButton } from "@/components/vocab/speak-button";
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
  const [rebuild, setRebuild] = useState(0);
  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState<boolean | null>(null);
  const [editing, setEditing] = useState<Sentence | null>(null);

  // The queue is built when filters change, not on every progress update,
  // so a word stays on screen after you mark it learned.
  const queue = useMemo(() => {
    const ids = app.items
      .filter((i) => (!day || i.day === Number(day)) && (!topic || i.topic === topic) && (!level || i.level === level) && (scope === "all" || statusOf(app, i.id) === "new"))
      .map((i) => i.id);
    if (wordParam && app.items.some((i) => i.id === wordParam) && !ids.includes(wordParam)) ids.unshift(wordParam);
    return ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, day, topic, level, rebuild, wordParam, app.items.length]);

  const startIndex = wordParam ? Math.max(0, queue.indexOf(wordParam)) : 0;
  const [prevKey, setPrevKey] = useState("");
  const key = `${scope}|${day}|${topic}|${level}|${rebuild}|${wordParam}`;
  if (key !== prevKey) {
    setPrevKey(key);
    setIndex(startIndex);
  }

  const item = app.items.find((i) => i.id === queue[Math.min(index, queue.length - 1)]);
  const p = item ? app.progress[item.id] : undefined;
  const status = item ? statusOf(app, item.id) : "new";
  const showRu = reveal ?? app.settings.showTranslation;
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
    toast("Marked as learned. First review is scheduled for tomorrow.");
  };

  const filters = (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <Segmented label="Words to show" value={scope} onChange={(v) => { setScope(v); if (wordParam || dayParam) router.replace("/learn"); }} options={[{ value: "new", label: "New words" }, { value: "all", label: "All words" }]} />
      {days.length > 0 && (
        <div className="w-52">
          <Select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Plan day">
            <option value="">All days</option>
            {days.map((d) => <option key={d.day} value={d.day}>Day {d.day} · {d.started}/{d.total} started</option>)}
          </Select>
        </div>
      )}
      <div className="w-40"><Select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic"><option value="">All topics</option>{allTopics(app).map((t) => <option key={t}>{t}</option>)}</Select></div>
      <div className="w-32"><Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level"><option value="">All levels</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</Select></div>
    </div>
  );

  if (app.items.length === 0) {
    return (
      <>
        <PageHeader title="Learn" />
        <EmptyState icon={<BookOpenCheck />} title="Nothing to learn yet" description="Add some vocabulary first." actions={<LinkButton href="/library" variant="primary">Open library</LinkButton>} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Learn" description="One word at a time: read it, understand it, then use it in a sentence of your own." />
      {filters}

      {!item ? (
        <EmptyState
          icon={<PartyPopper />}
          title={scope === "new" ? (day ? `Day ${day} is fully started` : "No new words left here") : "No words match these filters"}
          description={scope === "new" ? "Every word in this selection has been started. Pick another day, review with flashcards, or show all words." : "Try a different day, topic or level."}
          actions={<><LinkButton href="/review" variant="primary">Go to review</LinkButton><Button onClick={() => setScope("all")}>Show all words</Button></>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-6">
            <Card className="rise p-6 sm:p-8" key={item.id}>
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <TypeBadge type={item.type} />
                {item.pos && <Badge>{item.pos}</Badge>}
                {item.level && <Badge tone="accent">{item.level}</Badge>}
                <Badge>{item.topic}</Badge>
                {item.day && <Badge tone="accent">Day {item.day}</Badge>}
                <span className="ml-auto"><StatusBadge status={status} /></span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3">
                <h2 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{item.term}</h2>
                <SpeakButton text={item.term} />
              </div>
              {item.ipa && <p className="ipa mt-1 text-lg text-muted">{item.ipa}</p>}

              <div className="mt-6 min-h-14">
                {showRu ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-serif text-2xl text-accent-ink sm:text-3xl">{item.translation}</p>
                    <Button variant="ghost" size="sm" onClick={() => setReveal(false)}><EyeOff className="size-4" />Hide</Button>
                  </div>
                ) : (
                  <Button onClick={() => setReveal(true)}><Eye className="size-4" />Show translation <Kbd>T</Kbd></Button>
                )}
              </div>

              {item.definition && <p className="mt-5 text-[15px] text-muted">{item.definition}</p>}

              {item.example ? (
                <figure className="mt-6 rounded-xl bg-surface-2 p-5">
                  <blockquote className="font-serif text-xl leading-relaxed"><TermHighlight text={item.example} term={item.term} /></blockquote>
                  {showRu && item.exampleTranslation && <figcaption className="mt-2 text-sm text-muted">{item.exampleTranslation}</figcaption>}
                </figure>
              ) : (
                <p className="mt-6 rounded-xl border border-dashed border-line-strong p-4 text-sm text-subtle">No example sentence stored for this entry. You can add one by editing it in the library.</p>
              )}

              {(item.collocations.length > 0 || item.synonyms.length > 0 || item.antonyms.length > 0) && (
                <dl className="mt-6 space-y-3 text-sm">
                  {([["Collocations", item.collocations], ["Synonyms", item.synonyms], ["Antonyms", item.antonyms]] as const).map(([label, list]) =>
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

            <Card className="space-y-6 p-6 sm:p-8">
              <SentenceWriter key={`${item.id}-${editing?.id ?? "new"}`} item={item} editing={editing} onSaved={() => setEditing(null)} onCancelEdit={() => setEditing(null)} />
              <SentenceList sentences={sentences} onEdit={setEditing} />
            </Card>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
            <Card className="p-4">
              <p className="num mb-3 text-center text-sm text-muted">{Math.min(index + 1, queue.length)} of {queue.length}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => go(-1)} disabled={index <= 0}><ChevronLeft className="size-4" />Previous</Button>
                <Button onClick={() => go(1)} disabled={index >= queue.length - 1}>Next<ChevronRight className="size-4" /></Button>
              </div>
              <p className="mt-3 text-center text-xs text-subtle"><Kbd>←</Kbd> <Kbd>→</Kbd> to move</p>
            </Card>
            <Card className="space-y-2 p-4">
              {status === "new" ? (
                <Button variant="primary" size="lg" className="w-full" onClick={learned}><Check className="size-4" />Mark as learned</Button>
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-xl bg-accent-soft px-4 py-2.5 text-sm font-medium text-accent-ink"><span className="flex items-center gap-2"><Check className="size-4" />Learned</span><StatusBadge status={status} /></div>
                  {status !== "mastered" && p && p.successes === 0 && p.failures === 0 && (
                    <Button variant="ghost" size="sm" className="w-full" onClick={() => actions.undoLearned(item.id)}><RotateCcw className="size-4" />Undo</Button>
                  )}
                </>
              )}
              <Button className="w-full" onClick={() => actions.toggleFavorite(item.id)} aria-pressed={item.favorite}>
                <Star className={cn("size-4", item.favorite && "fill-warn text-warn")} />{item.favorite ? "In favourites" : "Add to favourites"}
              </Button>
              <p className="px-1 pt-1 text-xs text-subtle">Learned means you have studied the word. Mastery comes only from successful reviews over time.</p>
            </Card>
            {scope === "new" && <Button variant="ghost" size="sm" className="w-full" onClick={() => setRebuild((n) => n + 1)}><Plus className="size-4" />Refresh queue</Button>}
          </aside>
        </div>
      )}
    </>
  );
}
