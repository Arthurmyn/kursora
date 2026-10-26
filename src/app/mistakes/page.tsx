"use client";

import { useState } from "react";
import { Check, NotebookPen, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { formatDate } from "@/lib/dates";
import type { Sentence } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Button, LinkButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/fields";
import { Card, EmptyState, PageHeader, Segmented } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

export default function MistakesPage() {
  const app = useApp();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [del, setDel] = useState<Sentence | null>(null);
  const all = app.sentences.filter((s) => s.status === "needs-improvement");
  const open = all.filter((s) => !s.resolved);
  const resolved = all.filter((s) => s.resolved);
  const list = (tab === "open" ? open : resolved).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <>
      <PageHeader title="Mistake journal" description="Sentences you marked as needing improvement. Practise them again and resolve them when you are happy." />
      <div className="mb-5">
        <Segmented label="Show" value={tab} onChange={setTab} options={[{ value: "open", label: `Open (${open.length})` }, { value: "resolved", label: `Resolved (${resolved.length})` }]} />
      </div>
      {list.length === 0 ? (
        <EmptyState
          icon={<NotebookPen />}
          title={tab === "open" ? "No open entries" : "Nothing resolved yet"}
          description={tab === "open" ? "When you save a sentence as “Needs improvement” in Learn or Sentence practice, it is kept here." : "Entries you resolve are listed here."}
          actions={tab === "open" ? <LinkButton href="/practice" variant="primary">Go to sentence practice</LinkButton> : undefined}
        />
      ) : (
        <ul className="space-y-4">
          {list.map((s) => {
            const item = app.items.find((i) => i.id === s.itemId);
            return (
              <li key={s.id}>
                <Card className="p-5 sm:p-6">
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <p><span className="font-serif text-xl font-semibold">{item?.term ?? "Deleted word"}</span>{item && <span className="ml-3 text-sm text-muted">{item.translation}</span>}</p>
                    <span className="text-xs text-subtle">{formatDate(s.createdAt)}{s.resolved && s.resolvedAt ? ` · resolved ${formatDate(s.resolvedAt)}` : ""}</span>
                  </div>
                  <p className="rounded-xl bg-surface-2 p-4 font-serif text-lg leading-relaxed">{s.text}</p>
                  <label className="mt-4 block text-[13px] font-medium text-muted" htmlFor={`n-${s.id}`}>My notes</label>
                  <Textarea id={`n-${s.id}`} rows={2} defaultValue={s.note} onBlur={(e) => e.target.value !== s.note && actions.setSentenceNote(s.id, e.target.value)} placeholder="What do you want to fix or remember?" className="mt-1.5" />
                  <div className="mt-4 flex flex-wrap gap-2">
                    {item && <LinkButton href={`/practice?word=${item.id}`} variant="primary" size="sm"><RotateCcw className="size-4" />Practice again</LinkButton>}
                    {s.resolved ? (
                      <Button size="sm" onClick={() => actions.resolveSentence(s.id, false)}><Undo2 className="size-4" />Reopen</Button>
                    ) : (
                      <Button size="sm" onClick={() => { actions.resolveSentence(s.id, true); toast("Marked as resolved"); }}><Check className="size-4" />Mark as resolved</Button>
                    )}
                    <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setDel(s)} aria-label="Delete entry"><Trash2 className="size-4" /></Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete this sentence?" description="It will be removed from the journal and from the word's saved sentences." confirmLabel="Delete" danger onConfirm={() => del && actions.deleteSentence(del.id)} />
    </>
  );
}
