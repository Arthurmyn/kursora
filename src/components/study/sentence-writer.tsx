"use client";

import { useState } from "react";
import { Check, Eraser, Pencil, Send, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { containsTerm, wordCount } from "@/lib/highlight";
import type { Sentence, SentenceStatus, VocabItem } from "@/lib/types";
import { actions } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";
import { TermHighlight } from "@/components/vocab/term-highlight";

/**
 * Write → Submit (compare with the example) → rate yourself → Save.
 * Nothing here checks grammar. The only mechanical check is whether the
 * target word appears in the text.
 */
export function SentenceWriter({
  item, editing, onSaved, onCancelEdit,
}: { item: VocabItem; editing?: Sentence | null; onSaved?: () => void; onCancelEdit?: () => void }) {
  const [text, setText] = useState(editing?.text ?? "");
  const [stage, setStage] = useState<"write" | "compare">("write");
  const [status, setStatus] = useState<SentenceStatus | null>(editing?.status ?? null);
  const [note, setNote] = useState(editing?.note ?? "");
  const words = wordCount(text);
  const found = containsTerm(text, item.term);

  const save = () => {
    if (!status) return;
    actions.saveSentence({ id: editing?.id, itemId: item.id, text, status, note });
    toast(status === "needs-improvement" ? "Saved to your Mistake Journal" : "Sentence saved");
    setText("");
    setNote("");
    setStatus(null);
    setStage("write");
    onSaved?.();
  };

  return (
    <section aria-labelledby="sw-h" className="space-y-3">
      <h3 id="sw-h" className="font-serif text-xl font-semibold">
        Write your own sentence using <span className="rounded-md bg-accent-soft px-1.5 text-accent-ink">{item.term}</span>
      </h3>
      {editing && <p className="text-[13px] text-muted">Editing a saved sentence from {new Date(editing.createdAt).toLocaleDateString("en-GB")}.</p>}

      {stage === "write" ? (
        <>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder={`Use “${item.term}” in a sentence about your own life or opinion…`}
            aria-label={`Your sentence using ${item.term}`}
            className="text-base"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="num text-[13px] text-subtle">{words} {words === 1 ? "word" : "words"}</span>
            <div className="flex gap-2">
              {text && <Button variant="ghost" onClick={() => setText("")}><Eraser className="size-4" />Clear</Button>}
              {editing && <Button variant="ghost" onClick={onCancelEdit}>Cancel</Button>}
              <Button variant="primary" disabled={!text.trim()} onClick={() => setStage("compare")}><Send className="size-4" />Submit</Button>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-surface-2 p-4">
              <p className="mb-1.5 text-xs font-medium text-subtle">Example</p>
              <p className="font-serif text-[17px] leading-relaxed">{item.example ? <TermHighlight text={item.example} term={item.term} /> : <span className="text-subtle">No example stored.</span>}</p>
            </div>
            <div className="rounded-xl border border-accent/40 bg-accent-soft/40 p-4">
              <p className="mb-1.5 text-xs font-medium text-subtle">Your sentence · {words} words</p>
              <p className="font-serif text-[17px] leading-relaxed"><TermHighlight text={text} term={item.term} /></p>
            </div>
          </div>
          <p className={cn("flex items-center gap-2 text-[13px]", found ? "text-accent-ink" : "text-warn")}>
            {found ? <Check className="size-4" /> : <TriangleAlert className="size-4" />}
            {found ? "The target word appears in your sentence." : "The target word was not found in your sentence (inflected forms may be missed)."}
            <span className="text-subtle">This is a text match only. Grammar is not checked.</span>
          </p>
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-muted">How does it feel? Compare it with the example, then decide.</legend>
            <div className="flex flex-wrap gap-2">
              {([["confident", "Confident"], ["needs-improvement", "Needs improvement"]] as const).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={status === v}
                  onClick={() => setStatus(v)}
                  className={cn(
                    "h-10 rounded-xl border px-4 text-sm font-medium transition-colors",
                    status === v
                      ? v === "confident" ? "border-accent bg-accent-soft text-accent-ink" : "border-warn bg-warn-soft text-warn"
                      : "border-line-strong hover:bg-surface-2",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          {status === "needs-improvement" && (
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Optional note: what do you want to fix? (e.g. wrong preposition, too informal)" aria-label="Note" />
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="ghost" onClick={() => setStage("write")}><Pencil className="size-4" />Edit</Button>
            <Button variant="primary" disabled={!status} onClick={save}><Check className="size-4" />Save sentence</Button>
          </div>
        </div>
      )}
    </section>
  );
}
