"use client";

import { BookOpenCheck, Pencil, PenLine, Star, Trash2 } from "lucide-react";
import { formatDue } from "@/lib/dates";
import { cn } from "@/lib/cn";
import type { VocabItem } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Button, LinkButton } from "@/components/ui/button";
import { Badge, StatusBadge, TypeBadge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { SpeakButton } from "./speak-button";
import { TermHighlight } from "./term-highlight";

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid gap-1 border-t border-line py-3 sm:grid-cols-[130px_1fr] sm:gap-4">
    <dt className="text-[13px] text-subtle">{label}</dt>
    <dd className="text-sm">{children}</dd>
  </div>
);

export function ItemDetailDialog({
  item, onClose, onEdit, onDelete,
}: { item: VocabItem | null; onClose: () => void; onEdit: (i: VocabItem) => void; onDelete: (i: VocabItem) => void }) {
  const app = useApp();
  const live = item ? app.items.find((i) => i.id === item.id) ?? item : null;
  const p = live ? app.progress[live.id] : undefined;
  const sentences = live ? app.sentences.filter((s) => s.itemId === live.id) : [];

  return (
    <Dialog open={!!live} onClose={onClose} title={live?.term ?? ""} wide>
      {live && (
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {live.ipa && <span className="ipa text-muted">{live.ipa}</span>}
            <SpeakButton text={live.term} />
            <TypeBadge type={live.type} />
            {live.level && <Badge tone="accent">{live.level}</Badge>}
            {live.pos && <Badge>{live.pos}</Badge>}
            <Badge>{live.topic}</Badge>
            {live.day && <Badge tone="accent">Day {live.day}</Badge>}
          </div>
          <p className="font-serif text-2xl">{live.translation}</p>
          <dl className="mt-5">
            {live.definition && <Row label="Definition">{live.definition}</Row>}
            {live.example && (
              <Row label="Example">
                <p className="font-serif text-[17px] leading-relaxed"><TermHighlight text={live.example} term={live.term} /></p>
                {live.exampleTranslation && <p className="mt-1 text-muted">{live.exampleTranslation}</p>}
              </Row>
            )}
            {live.collocations.length > 0 && <Row label="Collocations"><Chips list={live.collocations} /></Row>}
            {live.synonyms.length > 0 && <Row label="Synonyms"><Chips list={live.synonyms} /></Row>}
            {live.antonyms.length > 0 && <Row label="Antonyms"><Chips list={live.antonyms} /></Row>}
            {live.notes && <Row label="Notes">{live.notes}</Row>}
            <Row label="Status">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <StatusBadge status={p?.status ?? "new"} />
                {p?.nextReview && p.status !== "new" && <span className="text-muted">Next review {formatDue(p.nextReview)}</span>}
                {p && <span className="num text-muted">{p.successes} passed · {p.failures} failed</span>}
              </div>
            </Row>
            <Row label="Source">
              {live.source ? `${live.source}${live.sourcePage ? `, p. ${live.sourcePage}` : ""}` : <span className="text-subtle">Not recorded</span>}
              <span className="ml-2 text-subtle">
                ({live.origin === "sample" ? "built-in sample" : live.origin === "plan" ? "from your 7-day plan spreadsheet" : live.origin === "pdf" ? "imported from PDF" : live.origin === "csv" ? "imported from CSV" : "added by you"})
              </span>
            </Row>
            {sentences.length > 0 && (
              <Row label="Your sentences">
                <ul className="space-y-1.5">
                  {sentences.slice(0, 3).map((s) => <li key={s.id} className="text-muted">“{s.text}”</li>)}
                </ul>
              </Row>
            )}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <LinkButton href={`/learn?word=${live.id}`} variant="primary" size="sm"><BookOpenCheck className="size-4" />Open in Learn</LinkButton>
            <LinkButton href={`/practice?word=${live.id}`} size="sm"><PenLine className="size-4" />Practise sentence</LinkButton>
            <Button size="sm" onClick={() => actions.toggleFavorite(live.id)} aria-pressed={live.favorite}>
              <Star className={cn("size-4", live.favorite && "fill-warn text-warn")} />{live.favorite ? "Favourite" : "Add to favourites"}
            </Button>
            <Button size="sm" onClick={() => onEdit(live)}><Pencil className="size-4" />Edit</Button>
            <Button size="sm" variant="danger" onClick={() => onDelete(live)}><Trash2 className="size-4" />Delete</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

function Chips({ list }: { list: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((c) => <span key={c} className="rounded-lg bg-surface-2 px-2.5 py-0.5 text-[13px]">{c}</span>)}
    </div>
  );
}
