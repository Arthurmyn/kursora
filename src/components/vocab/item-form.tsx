"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { uid } from "@/lib/cn";
import { LEVELS, POS_OPTIONS, TYPES } from "@/lib/constants";
import { normalizeTerm } from "@/lib/highlight";
import { allTopics } from "@/lib/stats";
import type { Level, VocabItem, VocabType } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { TagInput } from "@/components/ui/tag-input";
import { toast } from "@/components/ui/toast";

const blank = (): VocabItem => ({
  id: uid(), term: "", translation: "", ipa: "", pos: "", level: "B2", topic: "General", type: "word",
  definition: "", example: "", exampleTranslation: "", collocations: [], synonyms: [], antonyms: [],
  notes: "", source: "", origin: "manual", favorite: false, createdAt: new Date().toISOString(),
});

export function ItemFormDialog({ open, onClose, item }: { open: boolean; onClose: () => void; item?: VocabItem | null }) {
  // Remount the form whenever it opens so state starts fresh.
  return (
    <Dialog open={open} onClose={onClose} title={item ? "Edit entry" : "Add vocabulary"} wide>
      {open && <ItemForm key={item?.id ?? "new"} item={item ?? null} onClose={onClose} />}
    </Dialog>
  );
}

function ItemForm({ item, onClose }: { item: VocabItem | null; onClose: () => void }) {
  const app = useApp();
  const [f, setF] = useState<VocabItem>(() => item ?? blank());
  const [newTopic, setNewTopic] = useState("");
  const [error, setError] = useState("");
  const set = <K extends keyof VocabItem>(k: K, v: VocabItem[K]) => setF((p) => ({ ...p, [k]: v }));
  const topics = useMemo(() => allTopics({ items: app.items, customTopics: app.customTopics }), [app.items, app.customTopics]);

  const duplicate = useMemo(() => {
    const n = normalizeTerm(f.term);
    return n ? app.items.find((i) => i.id !== f.id && normalizeTerm(i.term) === n) : undefined;
  }, [f.term, f.id, app.items]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.term.trim()) return setError("Enter the English word or expression.");
    if (!f.translation.trim()) return setError("Enter the Russian translation.");
    const topic = newTopic.trim() || f.topic;
    const clean: VocabItem = {
      ...f,
      term: f.term.trim(),
      translation: f.translation.trim(),
      topic,
      sourcePage: f.sourcePage && f.sourcePage > 0 ? f.sourcePage : undefined,
    };
    if (newTopic.trim()) actions.addTopic(newTopic);
    if (item) {
      actions.updateItem(item.id, clean);
      toast("Entry updated");
    } else {
      actions.addItems([clean]);
      toast(`“${clean.term}” added to your library`);
    }
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4 pb-1">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="English *" htmlFor="f-term">
          <Input id="f-term" value={f.term} onChange={(e) => set("term", e.target.value)} autoFocus placeholder="mitigate" />
        </Field>
        <Field label="Russian translation *" htmlFor="f-ru">
          <Input id="f-ru" value={f.translation} onChange={(e) => set("translation", e.target.value)} placeholder="смягчать" />
        </Field>
      </div>
      {duplicate && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            “{duplicate.term}” is already in your library ({duplicate.translation}).{" "}
            <Link href={`/app/library?q=${encodeURIComponent(duplicate.term)}`} className="underline" onClick={onClose}>View it</Link>. You can still save this one.
          </span>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Type" htmlFor="f-type">
          <Select id="f-type" value={f.type} onChange={(e) => set("type", e.target.value as VocabType)}>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </Field>
        <Field label="Level (CEFR)" htmlFor="f-level">
          <Select id="f-level" value={f.level} onChange={(e) => set("level", e.target.value as Level | "")}>
            <option value="">Not set</option>
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Part of speech" htmlFor="f-pos">
          <Select id="f-pos" value={f.pos} onChange={(e) => set("pos", e.target.value)}>
            <option value="">Not set</option>
            {f.pos && !POS_OPTIONS.includes(f.pos) && <option>{f.pos}</option>}
            {POS_OPTIONS.map((p) => <option key={p}>{p}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Topic" htmlFor="f-topic">
          <Select id="f-topic" value={f.topic} onChange={(e) => set("topic", e.target.value)}>
            {topics.map((t) => <option key={t}>{t}</option>)}
          </Select>
        </Field>
        <Field label="Or create a new topic" htmlFor="f-ntopic">
          <Input id="f-ntopic" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="e.g. Law" />
        </Field>
      </div>
      <Field label="Pronunciation (IPA)" htmlFor="f-ipa">
        <Input id="f-ipa" value={f.ipa} onChange={(e) => set("ipa", e.target.value)} placeholder="/ˈmɪtɪɡeɪt/" className="ipa" />
      </Field>
      <Field label="English definition" htmlFor="f-def">
        <Textarea id="f-def" rows={2} value={f.definition} onChange={(e) => set("definition", e.target.value)} />
      </Field>
      <Field label="Example sentence" htmlFor="f-ex">
        <Textarea id="f-ex" rows={2} value={f.example} onChange={(e) => set("example", e.target.value)} />
      </Field>
      <Field label="Example translation (optional)" htmlFor="f-exru">
        <Textarea id="f-exru" rows={2} value={f.exampleTranslation} onChange={(e) => set("exampleTranslation", e.target.value)} />
      </Field>
      <Field label="Collocations" hint="Press Enter or comma to add each one." htmlFor="f-col">
        <TagInput id="f-col" value={f.collocations} onChange={(v) => set("collocations", v)} placeholder="mitigate the effects of" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Synonyms" htmlFor="f-syn"><TagInput id="f-syn" value={f.synonyms} onChange={(v) => set("synonyms", v)} /></Field>
        <Field label="Antonyms" htmlFor="f-ant"><TagInput id="f-ant" value={f.antonyms} onChange={(v) => set("antonyms", v)} /></Field>
      </div>
      <Field label="Notes" htmlFor="f-notes">
        <Textarea id="f-notes" rows={2} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <Field label="Source document" htmlFor="f-src">
          <Input id="f-src" value={f.source} onChange={(e) => set("source", e.target.value)} placeholder="Cambridge 17, Test 2" />
        </Field>
        <Field label="Page" htmlFor="f-page">
          <Input id="f-page" type="number" min={1} value={f.sourcePage ?? ""} onChange={(e) => set("sourcePage", e.target.value ? Number(e.target.value) : undefined)} />
        </Field>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary">{item ? "Save changes" : "Add to library"}</Button>
      </div>
    </form>
  );
}
