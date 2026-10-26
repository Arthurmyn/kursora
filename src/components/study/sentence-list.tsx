"use client";

import { Pencil, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/dates";
import type { Sentence } from "@/lib/types";
import { actions } from "@/hooks/use-app";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function SentenceList({ sentences, onEdit }: { sentences: Sentence[]; onEdit: (s: Sentence) => void }) {
  if (!sentences.length) return null;
  return (
    <section aria-label="Saved sentences" className="space-y-2">
      <h4 className="text-[13px] font-medium text-muted">Your saved attempts ({sentences.length})</h4>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {sentences.map((s) => (
          <li key={s.id} className="flex items-start gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-serif text-base leading-relaxed">{s.text}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-subtle">
                <Badge tone={s.status === "confident" ? "accent" : s.resolved ? "neutral" : "warn"}>
                  {s.status === "confident" ? "Confident" : s.resolved ? "Resolved" : "Needs improvement"}
                </Badge>
                <span>{formatDate(s.createdAt)}</span>
                {s.note && <span className="text-muted">· {s.note}</span>}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => onEdit(s)} aria-label="Edit sentence"><Pencil className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => actions.deleteSentence(s.id)} aria-label="Delete sentence"><Trash2 className="size-4" /></Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
