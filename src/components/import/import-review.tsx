"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Plus, XCircle } from "lucide-react";
import { cn, uid } from "@/lib/cn";
import { LEVELS, TYPES } from "@/lib/constants";
import { normalizeTerm } from "@/lib/highlight";
import { blankDraft, FIELD_LABEL, type Draft } from "@/lib/parse-entries";
import { allTopics } from "@/lib/stats";
import { getSnapshot } from "@/lib/store";
import type { Level, VocabItem, VocabType } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Button, LinkButton } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/fields";
import { Card } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

const STEP = 40;

export function ImportReview({
  initial, fileName, origin, onReset,
}: { initial: Draft[]; fileName: string; origin: "pdf" | "csv"; onReset: () => void }) {
  const app = useApp();
  const [drafts, setDrafts] = useState<Draft[]>(initial);
  const [defaultTopic, setDefaultTopic] = useState("General");
  const [defaultLevel, setDefaultLevel] = useState<Level | "">("");
  const [limit, setLimit] = useState(STEP);
  const [result, setResult] = useState<{ ok: boolean; count: number; message?: string } | null>(null);
  const topics = useMemo(() => allTopics(app), [app]);

  const known = useMemo(() => new Set(app.items.map((i) => normalizeTerm(i.term))), [app.items]);
  const dupIn = (d: Draft) => known.has(normalizeTerm(d.term));

  const update = (key: string, patch: Partial<Draft>) =>
    setDrafts((ds) =>
      ds.map((d) => {
        if (d.key !== key) return d;
        const edited = new Set(d.edited);
        for (const k of Object.keys(patch)) if (k !== "include") edited.add(k);
        return { ...d, ...patch, edited: [...edited] };
      }),
    );

  const importable = (d: Draft) => d.include && d.term.trim() && d.translation.trim();
  const selected = drafts.filter(importable);
  const missingTranslation = drafts.filter((d) => d.include && !d.translation.trim()).length;

  const doImport = () => {
    const items: VocabItem[] = selected.map((d) => ({
      id: uid(),
      term: d.term.trim(),
      translation: d.translation.trim(),
      ipa: d.ipa.trim(),
      pos: d.pos.trim(),
      level: d.level || defaultLevel,
      topic: d.topic.trim() || defaultTopic,
      type: d.type,
      definition: d.definition,
      example: d.example.trim(),
      exampleTranslation: d.exampleTranslation.trim(),
      collocations: d.collocations,
      synonyms: d.synonyms,
      antonyms: d.antonyms,
      notes: d.notes,
      source: fileName,
      sourcePage: d.page,
      origin,
      favorite: false,
      createdAt: new Date().toISOString(),
    }));
    const customTopics = new Set(topics.map((t) => t.toLowerCase()));
    items.forEach((i) => !customTopics.has(i.topic.toLowerCase()) && (actions.addTopic(i.topic), customTopics.add(i.topic.toLowerCase())));
    actions.addItems(items, fileName);
    // Verify against the store rather than assuming success.
    const snap = getSnapshot();
    const saved = new Set(snap.items.map((i) => i.id));
    const count = items.filter((i) => saved.has(i.id)).length;
    if (count === items.length && !snap.storageError) {
      setResult({ ok: true, count });
      toast(`Imported ${count} ${count === 1 ? "entry" : "entries"}`);
    } else {
      setResult({ ok: false, count, message: snap.storageError ?? "Some entries could not be saved." });
    }
  };

  if (result) {
    return (
      <Card className="rise p-8 text-center">
        {result.ok ? <CheckCircle2 className="mx-auto mb-3 size-8 text-accent" /> : <XCircle className="mx-auto mb-3 size-8 text-danger" />}
        <h2 className="font-serif text-2xl font-semibold">{result.ok ? `Imported ${result.count} ${result.count === 1 ? "entry" : "entries"}` : "Import did not complete"}</h2>
        <p className="mt-2 text-sm text-muted">{result.ok ? `Saved to your library with “${fileName}” as the source.` : result.message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <LinkButton href="/library" variant="primary">Open library</LinkButton>
          <LinkButton href="/learn">Start learning</LinkButton>
          <Button onClick={onReset}>Import another file</Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Default topic" hint="Used for entries without their own topic.">
            <Select value={defaultTopic} onChange={(e) => setDefaultTopic(e.target.value)}>{topics.map((t) => <option key={t}>{t}</option>)}</Select>
          </Field>
          <Field label="Default level" hint="Used for entries without a level.">
            <Select value={defaultLevel} onChange={(e) => setDefaultLevel(e.target.value as Level | "")}><option value="">Not set</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</Select>
          </Field>
          <div className="flex gap-2">
            <Button onClick={() => setDrafts((ds) => ds.map((d) => ({ ...d, topic: defaultTopic, edited: [...new Set([...d.edited, "topic"])] })))}>Apply topic to all</Button>
          </div>
        </div>
        <p className="mt-4 text-[13px] text-subtle">
          <span className="text-accent-ink">From file</span> = read directly from {origin === "pdf" ? "the PDF" : "the CSV"}. <span className="text-fg">Added by you</span> = typed or changed here. <span className="text-warn">Missing</span> = not found, and left empty rather than invented.
        </p>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="num text-sm text-muted">{selected.length} of {drafts.length} ready to import</p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setDrafts((ds) => ds.map((d) => ({ ...d, include: true })))}>Select all</Button>
          <Button size="sm" onClick={() => setDrafts((ds) => ds.map((d) => ({ ...d, include: false })))}>Select none</Button>
          <Button size="sm" onClick={() => setDrafts((ds) => [blankDraft({ edited: [], include: true }), ...ds])}><Plus className="size-4" />Add entry</Button>
        </div>
      </div>

      <ul className="space-y-3">
        {drafts.slice(0, limit).map((d) => (
          <DraftRow key={d.key} d={d} dup={dupIn(d)} topics={topics} onChange={(p) => update(d.key, p)} />
        ))}
      </ul>
      {drafts.length > limit && <div className="text-center"><Button onClick={() => setLimit((l) => l + STEP)}>Show {Math.min(STEP, drafts.length - limit)} more</Button></div>}

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 p-4 shadow-card backdrop-blur md:bottom-4">
        <div className="text-sm">
          <p className="font-medium">{selected.length} {selected.length === 1 ? "entry" : "entries"} will be added to your library</p>
          {missingTranslation > 0 && <p className="text-warn">{missingTranslation} selected without a translation will be skipped. Add one to include it.</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onReset}>Cancel</Button>
          <Button variant="primary" size="lg" disabled={selected.length === 0} onClick={doImport}>Import {selected.length}</Button>
        </div>
      </div>
      <Link href="/library" className="sr-only">Library</Link>
    </div>
  );
}

function DraftRow({ d, dup, topics, onChange }: { d: Draft; dup: boolean; topics: string[]; onChange: (p: Partial<Draft>) => void }) {
  const [open, setOpen] = useState(false);
  const tracked = ["term", "translation", "ipa", "pos", "level", "example", "definition"];
  const fromFile = tracked.filter((k) => d.extracted.includes(k) && !d.edited.includes(k));
  const byYou = tracked.filter((k) => d.edited.includes(k) && (d as unknown as Record<string, string>)[k]);
  const missing = ["translation", "example", "ipa"].filter((k) => !(d as unknown as Record<string, string>)[k]);
  const canImport = d.term.trim() && d.translation.trim();

  return (
    <li className={cn("rounded-2xl border bg-surface p-4 transition-opacity", d.include ? "border-line" : "border-line opacity-60")}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={d.include} onChange={(e) => onChange({ include: e.target.checked })} className="mt-3 size-4" aria-label={`Include ${d.term || "entry"}`} />
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
          <Input value={d.term} onChange={(e) => onChange({ term: e.target.value })} placeholder="English term" aria-label="English term" className="font-serif text-base font-semibold" />
          <Input value={d.translation} onChange={(e) => onChange({ translation: e.target.value })} placeholder="Russian translation" aria-label="Russian translation" className={cn(!d.translation && "border-warn")} />
          <Input value={d.example} onChange={(e) => onChange({ example: e.target.value })} placeholder="Example sentence (optional)" aria-label="Example sentence" className="sm:col-span-2" />
        </div>
        <Button variant="ghost" size="icon" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="More fields"><ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} /></Button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 pl-7 text-xs">
        {d.page && <span className="text-subtle">Page {d.page}</span>}
        {fromFile.length > 0 && <span className="text-accent-ink">From file: {fromFile.map((k) => FIELD_LABEL[k]).join(", ")}</span>}
        {byYou.length > 0 && <span>Added by you: {byYou.map((k) => FIELD_LABEL[k]).join(", ")}</span>}
        {missing.length > 0 && <span className="text-warn">Missing: {missing.map((k) => FIELD_LABEL[k]).join(", ")}</span>}
        {dup && <span className="flex items-center gap-1 text-warn"><AlertTriangle className="size-3.5" />Already in your library</span>}
        {d.include && !canImport && <span className="text-danger">Needs a term and translation</span>}
      </div>

      {open && (
        <div className="mt-4 grid gap-3 pl-7 sm:grid-cols-3">
          <Field label="IPA"><Input value={d.ipa} onChange={(e) => onChange({ ipa: e.target.value })} className="ipa" /></Field>
          <Field label="Part of speech"><Input value={d.pos} onChange={(e) => onChange({ pos: e.target.value })} /></Field>
          <Field label="Type"><Select value={d.type} onChange={(e) => onChange({ type: e.target.value as VocabType })}>{TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</Select></Field>
          <Field label="Level"><Select value={d.level} onChange={(e) => onChange({ level: e.target.value as Level | "" })}><option value="">Use default</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</Select></Field>
          <Field label="Topic"><Select value={d.topic} onChange={(e) => onChange({ topic: e.target.value })}><option value="">Use default</option>{topics.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Definition"><Input value={d.definition} onChange={(e) => onChange({ definition: e.target.value })} /></Field>
          <Field label="Example translation" className="sm:col-span-3"><Input value={d.exampleTranslation} onChange={(e) => onChange({ exampleTranslation: e.target.value })} /></Field>
        </div>
      )}
    </li>
  );
}
