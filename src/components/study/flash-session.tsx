"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Eye, RotateCcw, Trophy } from "lucide-react";
import { cn } from "@/lib/cn";
import { previewInterval } from "@/lib/srs";
import type { Direction, Rating, VocabItem } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Card, Kbd, Progress } from "@/components/ui/misc";
import { SpeakButton } from "@/components/vocab/speak-button";
import { TermHighlight } from "@/components/vocab/term-highlight";

const MAX_REPEATS = 2;

const RATINGS: { rating: Rating; label: string; key: string; tone: string }[] = [
  { rating: "again", label: "Again", key: "1", tone: "hover:border-danger hover:bg-danger-soft hover:text-danger" },
  { rating: "hard", label: "Hard", key: "2", tone: "hover:border-warn hover:bg-warn-soft hover:text-warn" },
  { rating: "easy", label: "Easy", key: "3", tone: "hover:border-accent hover:bg-accent-soft hover:text-accent-ink" },
];

export function FlashSession({
  ids, direction, kind, onExit,
}: { ids: string[]; direction: Direction; kind: "flashcards" | "review"; onExit: () => void }) {
  const app = useApp();
  const [queue, setQueue] = useState(ids);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState({ again: 0, hard: 0, easy: 0 });
  const repeats = useRef(new Map<string, number>());
  const logged = useRef(false);

  const total = ids.length;
  const done = pos >= queue.length;
  const item = useMemo(() => app.items.find((i) => i.id === queue[pos]), [app.items, queue, pos]);
  const answered = tally.again + tally.hard + tally.easy;
  // Unique cards finished = position minus requeued repeats already passed.
  const uniqueDone = Math.min(total, new Set(queue.slice(0, pos)).size);

  const rate = (rating: Rating) => {
    if (!item || !flipped) return;
    actions.rate(item.id, rating);
    setTally((t) => ({ ...t, [rating]: t[rating] + 1 }));
    const n = repeats.current.get(item.id) ?? 0;
    if (rating === "again" && n < MAX_REPEATS) {
      repeats.current.set(item.id, n + 1);
      setQueue((q) => [...q, item.id]);
    }
    setPos((p) => p + 1);
    setFlipped(false);
  };

  useEffect(() => {
    if (done && !logged.current && answered > 0) {
      logged.current = true;
      actions.logSession(answered, kind);
    }
  }, [done, answered, kind]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select, dialog[open]")) return;
      if (e.key === " " || e.key === "Enter") {
        if ((e.target as HTMLElement).closest("button, a")) return;
        e.preventDefault();
        if (!done) setFlipped((f) => !f);
      } else if (flipped && ["1", "2", "3"].includes(e.key)) {
        rate(RATINGS[Number(e.key) - 1].rating);
      } else if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (done) {
    return (
      <Card className="rise mx-auto max-w-xl p-8 text-center sm:p-12">
        <Trophy className="mx-auto mb-4 size-8 text-accent" strokeWidth={1.5} />
        <h2 className="text-3xl font-semibold">{answered ? "Session complete" : "Nothing reviewed"}</h2>
        <p className="mt-2 text-muted">{answered ? `You rated ${answered} ${answered === 1 ? "card" : "cards"}. Schedules are saved.` : "You left before rating any cards."}</p>
        {answered > 0 && (
          <dl className="num mx-auto mt-8 grid max-w-sm grid-cols-3 divide-x divide-line rounded-xl border border-line">
            {([["Again", tally.again], ["Hard", tally.hard], ["Easy", tally.easy]] as const).map(([l, v]) => (
              <div key={l} className="py-3"><dd className="text-2xl font-semibold">{v}</dd><dt className="text-xs text-muted">{l}</dt></div>
            ))}
          </dl>
        )}
        <div className="mt-8 flex justify-center gap-2"><Button variant="primary" onClick={onExit}>Done</Button></div>
      </Card>
    );
  }

  if (!item) return null;
  const p = app.progress[item.id];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onExit}><ArrowLeft className="size-4" />End session</Button>
        <Progress value={uniqueDone} max={total} label="Session progress" className="flex-1" />
        <span className="num text-sm text-muted">{uniqueDone}/{total}</span>
      </div>

      <div className="flip-scene">
        <div className="flip-card" data-flipped={flipped} key={`${item.id}-${pos}`}>
          <CardFace className="front" hidden={flipped} onClick={() => setFlipped(true)}>
            <Front item={item} direction={direction} />
            <p className="mt-auto pt-8 text-sm text-subtle">Press <Kbd>Space</Kbd> to reveal</p>
          </CardFace>
          <CardFace className="back" hidden={!flipped} onClick={() => undefined}>
            <Back item={item} direction={direction} />
          </CardFace>
        </div>
      </div>

      <div className="mt-6 min-h-[88px]">
        {!flipped ? (
          <Button variant="primary" size="lg" className="w-full" onClick={() => setFlipped(true)}><Eye className="size-4" />Reveal answer</Button>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {RATINGS.map((r) => (
              <button key={r.rating} onClick={() => rate(r.rating)} className={cn("flex h-[72px] flex-col items-center justify-center gap-0.5 rounded-xl border border-line-strong bg-surface transition-colors active:scale-[0.98]", r.tone)}>
                <span className="text-[15px] font-semibold">{r.label}</span>
                <span className="num text-xs text-subtle">{previewInterval(p, r.rating)} · <Kbd>{r.key}</Kbd></span>
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-subtle"><RotateCcw className="mr-1 inline size-3" />Again cards come back later in this session. <Check className="mx-1 inline size-3" />Esc ends it.</p>
    </div>
  );
}

function CardFace({ className, children, hidden, onClick }: { className: string; children: React.ReactNode; hidden: boolean; onClick: () => void }) {
  return (
    <div
      className={cn("flip-face flex min-h-[340px] flex-col rounded-3xl border border-line bg-surface p-7 shadow-card sm:min-h-[380px] sm:p-10", className, className === "front" && "cursor-pointer")}
      aria-hidden={hidden}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

function Front({ item, direction }: { item: VocabItem; direction: Direction }) {
  return (
    <div className="my-auto text-center">
      {direction === "en-ru" ? (
        <>
          <p className="text-4xl font-semibold leading-tight sm:text-5xl">{item.term}</p>
          {item.ipa && <p className="ipa mt-2 text-lg text-muted">{item.ipa}</p>}
          <div className="mt-2"><SpeakButton text={item.term} /></div>
        </>
      ) : (
        <p className="text-3xl font-semibold leading-snug sm:text-4xl">{item.translation}</p>
      )}
      <p className="mt-4 text-xs text-subtle">{item.pos}{item.pos && item.level ? " · " : ""}{item.level}</p>
    </div>
  );
}

function Back({ item, direction }: { item: VocabItem; direction: Direction }) {
  return (
    <div className="my-auto space-y-4 text-center">
      {direction === "en-ru" ? (
        <>
          <p className="text-3xl font-semibold text-accent-ink sm:text-4xl">{item.translation}</p>
          {item.definition && <p className="text-[15px] text-muted">{item.definition}</p>}
        </>
      ) : (
        <>
          <p className="text-4xl font-semibold sm:text-5xl">{item.term}</p>
          {item.ipa && <p className="ipa text-lg text-muted">{item.ipa}</p>}
          <SpeakButton text={item.term} />
        </>
      )}
      {item.example && (
        <p className="mx-auto max-w-[44ch] rounded-xl bg-surface-2 px-4 py-3 text-left text-lg leading-relaxed">
          <TermHighlight text={item.example} term={item.term} />
        </p>
      )}
      {item.synonyms.length > 0 && (
        <p className="text-sm text-muted"><span className="text-subtle">Synonyms: </span>{item.synonyms.slice(0, 5).join(", ")}</p>
      )}
      {direction === "en-ru" && item.collocations.length > 0 && (
        <p className="text-sm text-muted">{item.collocations.slice(0, 3).join(" · ")}</p>
      )}
    </div>
  );
}
