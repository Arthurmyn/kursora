"use client";

import { useMemo, useState } from "react";
import { Layers, Play, Shuffle, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { planDays } from "@/lib/plan";
import { allTopics, dueItems, statusOf } from "@/lib/stats";
import type { Direction } from "@/lib/types";
import { useApp } from "@/hooks/use-app";
import { Button, LinkButton } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { Card, EmptyState, PageHeader, Segmented } from "@/components/ui/misc";
import { FlashSession } from "@/components/study/flash-session";

type Scope = "due" | "learned" | "all";

function shuffle<T>(a: T[]): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function FlashcardsPage() {
  const app = useApp();
  const [direction, setDirection] = useState<Direction>(app.settings.direction);
  const [scope, setScope] = useState<Scope>("learned");
  const [topic, setTopic] = useState("");
  const [day, setDay] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [doShuffle, setDoShuffle] = useState(true);
  const [session, setSession] = useState<string[] | null>(null);

  const pool = useMemo(() => {
    const due = new Set(dueItems(app).map((i) => i.id));
    return app.items.filter((i) => {
      if (topic && i.topic !== topic) return false;
      if (day && i.day !== Number(day)) return false;
      if (favOnly && !i.favorite) return false;
      if (scope === "due") return due.has(i.id);
      if (scope === "learned") return statusOf(app, i.id) !== "new";
      return true;
    });
  }, [app, scope, topic, day, favOnly]);
  const dayList = planDays(app);

  if (session) {
    return <FlashSession ids={session} direction={direction} kind="flashcards" onExit={() => setSession(null)} />;
  }

  const start = () => {
    const ids = pool.map((i) => i.id);
    setSession(doShuffle ? shuffle(ids) : ids);
  };

  return (
    <>
      <PageHeader title="Flashcards" description="Flip, recall, then rate yourself. Your rating sets when the word comes back." />
      {app.items.length === 0 ? (
        <EmptyState icon={<Layers />} title="No cards yet" description="Add vocabulary to the library to create flashcards." actions={<LinkButton href="/app/library" variant="primary">Open library</LinkButton>} />
      ) : (
        <Card className="mx-auto max-w-2xl space-y-6 p-6 sm:p-8">
          <div className="space-y-2">
            <p className="text-[13px] font-medium text-muted">Direction</p>
            <Segmented label="Direction" value={direction} onChange={setDirection} options={[{ value: "en-ru", label: "English → Russian" }, { value: "ru-en", label: "Russian → English" }]} />
          </div>
          <div className="space-y-2">
            <p className="text-[13px] font-medium text-muted">Cards</p>
            <Segmented label="Card scope" value={scope} onChange={setScope} options={[{ value: "due", label: "Due today" }, { value: "learned", label: "Started words" }, { value: "all", label: "Everything" }]} />
            {scope === "all" && <p className="text-[13px] text-subtle">Rating a new word here also starts it in your study schedule.</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {dayList.length > 0 && (
              <Select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Plan day"><option value="">All days</option>{dayList.map((d) => <option key={d.day} value={d.day}>Day {d.day}</option>)}</Select>
            )}
            <Select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic filter"><option value="">All topics</option>{allTopics(app).map((t) => <option key={t}>{t}</option>)}</Select>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setFavOnly((v) => !v)} aria-pressed={favOnly} className={cn(favOnly && "border-warn text-warn")}><Star className={cn("size-4", favOnly && "fill-warn")} />Favourites only</Button>
            <Button onClick={() => setDoShuffle((v) => !v)} aria-pressed={doShuffle} className={cn(doShuffle && "border-accent bg-accent-soft text-accent-ink")}><Shuffle className="size-4" />Shuffle</Button>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-line pt-5">
            <p className="num text-sm text-muted">{pool.length} {pool.length === 1 ? "card" : "cards"} in this deck</p>
            <Button variant="primary" size="lg" disabled={!pool.length} onClick={start}><Play className="size-4" />Start session</Button>
          </div>
          {pool.length === 0 && (
            <p className="text-sm text-muted">{scope === "due" ? "Nothing is due with these filters." : scope === "learned" ? "You have not started any words matching these filters. Learn some first, or choose Everything." : "No words match these filters."}</p>
          )}
        </Card>
      )}
    </>
  );
}
