"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Eye, PenLine, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { allTopics } from "@/lib/stats";
import type { Sentence } from "@/lib/types";
import { useApp } from "@/hooks/use-app";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Card, EmptyState, PageHeader, Segmented } from "@/components/ui/misc";
import { SentenceList } from "@/components/study/sentence-list";
import { SentenceWriter } from "@/components/study/sentence-writer";
import { TermHighlight } from "@/components/vocab/term-highlight";

export default function PracticePage() {
  const app = useApp();
  const router = useRouter();
  const wordParam = useSearchParams().get("word");
  const [topic, setTopic] = useState("");
  const [filter, setFilter] = useState<"needs" | "all">("needs");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Sentence | null>(null);
  const [showTr, setShowTr] = useState(false);

  const needs = useMemo(() => {
    const open = new Set(app.sentences.filter((s) => s.status === "needs-improvement" && !s.resolved).map((s) => s.itemId));
    const hasConfident = new Set(app.sentences.filter((s) => s.status === "confident").map((s) => s.itemId));
    return new Set(app.items.filter((i) => open.has(i.id) || !hasConfident.has(i.id)).map((i) => i.id));
  }, [app.items, app.sentences]);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return app.items.filter((i) => (!topic || i.topic === topic) && (filter === "all" || needs.has(i.id)) && (!n || i.term.toLowerCase().includes(n) || i.translation.toLowerCase().includes(n)));
  }, [app.items, topic, filter, needs, q]);

  const selected = app.items.find((i) => i.id === wordParam) ?? null;
  const select = (id: string) => { setEditing(null); setShowTr(false); router.replace(`/practice?word=${id}`, { scroll: false }); };
  const attempts = selected ? app.sentences.filter((s) => s.itemId === selected.id) : [];

  return (
    <>
      <PageHeader title="Sentence practice" description="Pick a word and write original sentences. You can keep several attempts per word and compare them later." />
      {app.items.length === 0 ? (
        <EmptyState icon={<PenLine />} title="No words to practise" description="Add vocabulary to the library first." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="space-y-3">
            <Select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic"><option value="">All topics</option>{allTopics(app).map((t) => <option key={t}>{t}</option>)}</Select>
            <Segmented label="Which words" value={filter} onChange={setFilter} className="w-full [&>button]:flex-1" options={[{ value: "needs", label: "Needs practice" }, { value: "all", label: "All words" }]} />
            <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" /><Input className="pl-10" placeholder="Find a word…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a word" /></div>
            <ul className="max-h-[60vh] overflow-y-auto rounded-2xl border border-line bg-surface">
              {list.length === 0 && <li className="p-5 text-sm text-muted">No words match. {filter === "needs" && "Everything in this topic has a confident sentence."}</li>}
              {list.slice(0, 200).map((i) => {
                const n = app.sentences.filter((s) => s.itemId === i.id).length;
                return (
                  <li key={i.id} className="border-b border-line last:border-b-0">
                    <button onClick={() => select(i.id)} aria-current={selected?.id === i.id} className={cn("flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2", selected?.id === i.id && "bg-accent-soft")}>
                      <span className="min-w-0"><span className="block truncate font-serif text-base font-semibold">{i.term}</span><span className="block truncate text-xs text-subtle">{i.topic}</span></span>
                      {n > 0 && <Badge className="num">{n}</Badge>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            {!selected ? (
              <EmptyState icon={<PenLine />} title="Choose a word" description="Select a word on the left to start writing." />
            ) : (
              <Card className="space-y-6 p-6 sm:p-8">
                <div>
                  <h2 className="font-serif text-4xl font-semibold tracking-tight">{selected.term}</h2>
                  {selected.ipa && <p className="ipa mt-1 text-muted">{selected.ipa}</p>}
                  <div className="mt-3">
                    {showTr ? <p className="font-serif text-xl text-accent-ink">{selected.translation}</p> : <Button size="sm" onClick={() => setShowTr(true)}><Eye className="size-4" />Show translation</Button>}
                  </div>
                  {selected.example && <p className="mt-4 rounded-xl bg-surface-2 p-4 font-serif text-lg leading-relaxed"><TermHighlight text={selected.example} term={selected.term} /></p>}
                </div>
                <SentenceWriter key={`${selected.id}-${editing?.id ?? "new"}`} item={selected} editing={editing} onSaved={() => setEditing(null)} onCancelEdit={() => setEditing(null)} />
                <SentenceList sentences={attempts} onEdit={setEditing} />
              </Card>
            )}
          </div>
        </div>
      )}
    </>
  );
}
