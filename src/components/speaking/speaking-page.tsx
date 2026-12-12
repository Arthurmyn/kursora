"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BookOpen, Mic, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { SPEAKING } from "@/lib/speaking";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/fields";
import { Card, EmptyState, PageHeader, Segmented } from "@/components/ui/misc";
import { Part2Practice, QuestionPractice } from "./practice";
import { RecordingItem, useRecordings } from "./ui";

type Tab = "1" | "2" | "3" | "mine";

export function SpeakingPage() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = (["1", "2", "3", "mine"].includes(params.get("part") ?? "") ? params.get("part") : "1") as Tab;
  const id = params.get("id");
  const followUp = params.get("follow") === "1";
  const [q, setQ] = useState("");
  const [partFilter, setPartFilter] = useState<"all" | "1" | "2" | "3">("all");
  const { items, loading, error } = useRecordings();

  const go = (part: Tab, nextId?: string, extra = "") => router.push(`/app/speaking?part=${part}${nextId ? `&id=${encodeURIComponent(nextId)}` : ""}${extra}`, { scroll: true });
  const needle = q.trim().toLowerCase();

  if (tab === "1" && id) {
    const t = SPEAKING.part1.find((x) => x.id === id);
    if (t) return <QuestionPractice key={t.id} part={1} title={t.topic} questions={t.questions} guide={t.guide} onBack={() => go("1")} />;
  }
  if (tab === "3" && id) {
    const t = SPEAKING.part3.find((x) => x.id === id);
    if (t) return <QuestionPractice key={t.id} part={3} title={t.topic} questions={t.questions} guide={t.guide} onBack={() => go("3")} />;
  }
  if (tab === "2" && id) {
    const c = SPEAKING.part2.find((x) => x.id === id);
    if (c && followUp) return <QuestionPractice key={`${c.id}-f`} part={3} title={c.title} questions={c.part3} guide={c.guide} onBack={() => go("2", c.id)} />;
    if (c) return <Part2Practice key={c.id} title={c.title} points={c.points} guide={c.guide} followUps={c.part3} onBack={() => go("2")} onFollowUps={() => go("2", c.id, "&follow=1")} />;
  }

  const countFor = (part: 1 | 2 | 3, topic: string) => items.filter((r) => r.part === part && r.topic === topic).length;
  const row = (key: string, title: string, meta: string, onClick: () => void, guide: boolean, done: number) => (
    <li key={key}>
      <button onClick={onClick} className="flex w-full items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 text-left transition-colors hover:bg-surface-2">
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold tracking-[-0.02em]">{title}</span>
          <span className="num block text-xs text-subtle">{meta}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {done > 0 && <Badge tone="accent"><Mic className="mr-1 size-3" />{done}</Badge>}
          {guide && <Badge><BookOpen className="mr-1 size-3" />Guide</Badge>}
        </span>
      </button>
    </li>
  );

  const part1 = SPEAKING.part1.filter((t) => !needle || t.topic.toLowerCase().includes(needle) || t.questions.some((x) => x.toLowerCase().includes(needle)));
  const part2 = SPEAKING.part2.filter((c) => !needle || c.title.toLowerCase().includes(needle));
  const part3 = SPEAKING.part3.filter((t) => !needle || t.topic.toLowerCase().includes(needle) || t.questions.some((x) => x.toLowerCase().includes(needle)));
  const recs = items.filter((r) => partFilter === "all" || String(r.part) === partFilter);

  return (
    <>
      <PageHeader title="Speaking" description="Questions for each part. Record your answer, listen back, and try again until it sounds natural." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Speaking part"
          value={tab}
          onChange={(v) => go(v)}
          options={[{ value: "1", label: "Part 1" }, { value: "2", label: "Part 2" }, { value: "3", label: "Part 3" }, { value: "mine", label: `My recordings${items.length ? ` (${items.length})` : ""}` }]}
        />
        {tab !== "mine" && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search topics and questions…" className="h-9 pl-9" aria-label="Search" />
          </div>
        )}
      </div>

      {tab === "1" && (
        <>
          <p className="mb-4 max-w-[62ch] text-sm text-muted">Short answers about familiar topics, usually 20–30 seconds each.</p>
          <ul className="space-y-2.5">{part1.map((t) => row(t.id, t.topic, `${t.questions.length} questions`, () => go("1", t.id), !!t.guide, countFor(1, t.topic)))}</ul>
          {part1.length === 0 && <p className="text-sm text-muted">No topics match “{q}”.</p>}
        </>
      )}
      {tab === "2" && (
        <>
          <p className="mb-4 max-w-[62ch] text-sm text-muted">One minute to prepare, then talk for up to two minutes. Each card has the follow-up Part 3 questions.</p>
          <ul className="space-y-2.5">{part2.map((c) => row(c.id, c.title.replace(/\.$/, ""), `${c.points.length} points${c.part3.length ? ` · ${c.part3.length} follow-up questions` : ""}`, () => go("2", c.id), !!c.guide, countFor(2, c.title)))}</ul>
          {part2.length === 0 && <p className="text-sm text-muted">No cards match “{q}”.</p>}
        </>
      )}
      {tab === "3" && (
        <>
          <p className="mb-4 max-w-[62ch] text-sm text-muted">Abstract discussion questions. Aim for a developed answer: opinion, reason, example.</p>
          <ul className="space-y-2.5">{part3.map((t) => row(t.id, t.topic, `${t.questions.length} questions`, () => go("3", t.id), !!t.guide, countFor(3, t.topic)))}</ul>
          {part3.length === 0 && <p className="text-sm text-muted">No topics match “{q}”.</p>}
        </>
      )}
      {tab === "mine" && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented label="Filter by part" value={partFilter} onChange={setPartFilter} options={[{ value: "all", label: "All" }, { value: "1", label: "Part 1" }, { value: "2", label: "Part 2" }, { value: "3", label: "Part 3" }]} />
            <p className="text-xs text-subtle">Recordings are stored only in this browser. They are not part of the JSON backup.</p>
          </div>
          {error ? (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
          ) : loading ? (
            <p className="text-sm text-muted">Loading recordings…</p>
          ) : recs.length === 0 ? (
            <EmptyState icon={<Mic />} title="No recordings yet" description="Pick a topic, press the microphone and answer out loud. Your recordings will appear here." />
          ) : (
            <ul className={cn("space-y-3")}>{recs.map((r) => <RecordingItem key={r.id} rec={r} showQuestion />)}</ul>
          )}
        </>
      )}
      <Card className="mt-10 border-dashed bg-transparent p-4 text-xs text-subtle">
        Question lists and guides come from the CD IELTS weekly speaking editions and Og&apos;abek Bekmurodov&apos;s topic guides. The guides are opened as the original PDFs.
      </Card>
    </>
  );
}
