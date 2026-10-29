"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { VocabItem } from "@/lib/types";
import { actions } from "@/hooks/use-app";

/** Inline synonym list. In Reading and Listening the answer is usually a paraphrase of the question. */
export function SynonymEditor({ item }: { item: VocabItem }) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const known = new Set(item.synonyms.map((s) => s.toLowerCase()));
    const fresh = draft
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter((s) => s && !known.has(s.toLowerCase()) && s.toLowerCase() !== item.term.toLowerCase());
    if (fresh.length) actions.updateItem(item.id, { synonyms: [...item.synonyms, ...fresh] });
    setDraft("");
  };

  return (
    <section aria-label="Synonyms and paraphrases" className="mt-6 rounded-2xl border border-line p-4 sm:p-5">
      <h3 className="text-sm font-semibold">Synonyms &amp; paraphrases</h3>
      <p className="mt-0.5 text-[13px] text-subtle">The test rarely repeats the word you learned. Note what it might say instead.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {item.synonyms.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-lg bg-accent-soft py-1 pl-3 pr-1.5 text-sm text-accent-ink">
            {s}
            <button onClick={() => actions.updateItem(item.id, { synonyms: item.synonyms.filter((x) => x !== s) })} className="rounded p-0.5 opacity-70 hover:opacity-100" aria-label={`Remove synonym ${s}`}>
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={add}
            placeholder={item.synonyms.length ? "Add another…" : "Add a synonym and press Enter"}
            aria-label={`Add a synonym for ${item.term}`}
            className="h-8 w-52 rounded-lg border border-line-strong bg-surface px-3 text-sm placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
          <button type="submit" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label="Add synonym"><Plus className="size-4" /></button>
        </form>
      </div>
    </section>
  );
}
