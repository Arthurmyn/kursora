"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpenCheck, CheckCircle2, Play } from "lucide-react";
import { formatDue } from "@/lib/dates";
import { dueItems } from "@/lib/stats";
import type { Direction } from "@/lib/types";
import { useApp } from "@/hooks/use-app";
import { Button, LinkButton } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Card, EmptyState, PageHeader, Segmented } from "@/components/ui/misc";
import { FlashSession } from "@/components/study/flash-session";

export default function ReviewPage() {
  const app = useApp();
  const [direction, setDirection] = useState<Direction>(app.settings.direction);
  const [session, setSession] = useState<string[] | null>(null);
  const due = dueItems(app);

  if (session) return <FlashSession ids={session} direction={direction} kind="review" onExit={() => setSession(null)} />;

  return (
    <>
      <PageHeader title="Review" description="Words scheduled for today, oldest first." />
      {due.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 />}
          title="Nothing due today"
          description={app.items.length === 0 ? "Add some vocabulary to get started." : "You are all caught up. Learn new words or practise freely with flashcards."}
          actions={<><LinkButton href="/learn" variant="primary"><BookOpenCheck className="size-4" />Learn new words</LinkButton><LinkButton href="/flashcards">Free practice</LinkButton></>}
        />
      ) : (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div>
              <p className="num font-serif text-4xl font-semibold">{due.length}</p>
              <p className="text-sm text-muted">{due.length === 1 ? "word is" : "words are"} due</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Direction" value={direction} onChange={setDirection} options={[{ value: "en-ru", label: "EN → RU" }, { value: "ru-en", label: "RU → EN" }]} />
              <Button variant="primary" size="lg" onClick={() => setSession(due.map((i) => i.id))}><Play className="size-4" />Start review</Button>
            </div>
          </Card>
          <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
            {due.slice(0, 100).map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0">
                <Link href={`/learn?word=${i.id}`} className="min-w-0 hover:underline">
                  <span className="font-serif text-lg font-semibold">{i.term}</span>
                  <span className="ml-3 text-sm text-muted">{i.translation}</span>
                </Link>
                <div className="flex shrink-0 items-center gap-4">
                  <StatusBadge status={app.progress[i.id]!.status} />
                  <span className="num hidden text-xs text-subtle sm:inline">due {formatDue(app.progress[i.id]!.nextReview!)}</span>
                </div>
              </li>
            ))}
          </ul>
          {due.length > 100 && <p className="text-center text-sm text-muted">Showing the first 100. The session includes all {due.length}.</p>}
        </div>
      )}
    </>
  );
}
