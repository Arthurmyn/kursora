"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { BookText, Download, FileUp, Pencil, Plus, Search, Sparkles, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { downloadText, itemsToCsv } from "@/lib/csv";
import { LEVELS, STATUSES, TYPES } from "@/lib/constants";
import { formatDue } from "@/lib/dates";
import { planDays } from "@/lib/plan";
import { allTopics, statusOf } from "@/lib/stats";
import type { Status, VocabItem, VocabType } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/fields";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { ItemDetailDialog } from "@/components/vocab/item-detail";
import { ItemFormDialog } from "@/components/vocab/item-form";

type Sort = "newest" | "az" | "level" | "status" | "due";
const PAGE = 50;
const LEVEL_ORDER: Record<string, number> = { B1: 1, B2: 2, C1: 3, C2: 4, "": 0 };
const STATUS_ORDER: Record<Status, number> = { learning: 0, review: 1, new: 2, mastered: 3 };

export default function LibraryPage() {
  const app = useApp();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("");
  const [type, setType] = useState<"" | VocabType>("");
  const [status, setStatus] = useState<"" | Status>("");
  const [day, setDay] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [coreOnly, setCoreOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");
  const [limit, setLimit] = useState(PAGE);
  const [form, setForm] = useState<{ open: boolean; item: VocabItem | null }>({ open: false, item: null });
  const [detail, setDetail] = useState<VocabItem | null>(null);
  const [del, setDel] = useState<VocabItem | null>(null);

  const topics = useMemo(() => allTopics(app), [app]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = app.items.filter((i) => {
      if (needle && !i.term.toLowerCase().includes(needle) && !i.translation.toLowerCase().includes(needle) && !i.synonyms.some((s) => s.toLowerCase().includes(needle))) return false;
      if (topic && i.topic !== topic) return false;
      if (level && i.level !== level) return false;
      if (type && i.type !== type) return false;
      if (status && statusOf(app, i.id) !== status) return false;
      if (day && i.day !== Number(day)) return false;
      if (coreOnly && i.core !== true) return false;
      if (favOnly && !i.favorite) return false;
      return true;
    });
    const cmp: Record<Sort, (a: VocabItem, b: VocabItem) => number> = {
      newest: () => 0,
      az: (a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }),
      level: (a, b) => LEVEL_ORDER[b.level] - LEVEL_ORDER[a.level] || a.term.localeCompare(b.term),
      status: (a, b) => STATUS_ORDER[statusOf(app, a.id)] - STATUS_ORDER[statusOf(app, b.id)],
      due: (a, b) => (app.progress[a.id]?.nextReview ?? "9") < (app.progress[b.id]?.nextReview ?? "9") ? -1 : 1,
    };
    return [...list].sort(cmp[sort]);
  }, [app, q, topic, level, type, status, day, favOnly, coreOnly, sort]);

  const planDayList = useMemo(() => planDays(app), [app]);
  const filtersActive = !!(q || topic || level || type || status || day || favOnly || coreOnly);
  const clear = () => { setQ(""); setTopic(""); setLevel(""); setType(""); setStatus(""); setDay(""); setFavOnly(false); setCoreOnly(false); };

  const exportCsv = () => {
    downloadText("lexis-vocabulary.csv", itemsToCsv(filtered), "text/csv");
    toast(`Exported ${filtered.length} entries`);
  };

  return (
    <>
      <PageHeader
        title="Vocabulary library"
        description={`${app.items.length} ${app.items.length === 1 ? "entry" : "entries"} stored in this browser.`}
        actions={
          <>
            <LinkButton href="/library/import"><FileUp className="size-4" />Import</LinkButton>
            <Button onClick={exportCsv} disabled={!filtered.length}><Download className="size-4" />CSV</Button>
            <Button variant="primary" onClick={() => setForm({ open: true, item: null })}><Plus className="size-4" />Add word</Button>
          </>
        }
      />

      {app.items.length === 0 ? (
        <EmptyState
          icon={<BookText />}
          title="Your library is empty"
          description="Add words by hand, import them from a PDF or CSV, or load the small built-in sample set to try the app."
          actions={
            <>
              <Button variant="primary" onClick={() => setForm({ open: true, item: null })}><Plus className="size-4" />Add a word</Button>
              <LinkButton href="/library/import"><FileUp className="size-4" />Import PDF or CSV</LinkButton>
              <Button onClick={() => { actions.loadSamples(); toast("Sample vocabulary loaded"); }}><Sparkles className="size-4" />Load sample set</Button>
            </>
          }
        />
      ) : (
        <>
          <div className="mb-5 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
              <Input value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Search English, Russian or synonyms…" className="pl-10" aria-label="Search vocabulary" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
              <Select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic">
                <option value="">All topics</option>
                {topics.map((t) => <option key={t}>{t}</option>)}
              </Select>
              <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Difficulty">
                <option value="">All levels</option>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </Select>
              <Select value={type} onChange={(e) => setType(e.target.value as "" | VocabType)} aria-label="Type">
                <option value="">All types</option>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
              <Select value={status} onChange={(e) => setStatus(e.target.value as "" | Status)} aria-label="Status">
                <option value="">All statuses</option>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
              {planDayList.length > 0 && (
                <Select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Plan day">
                  <option value="">All days</option>
                  {planDayList.map((d) => <option key={d.day} value={d.day}>Day {d.day}</option>)}
                </Select>
              )}
              <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
                <option value="newest">Newest first</option>
                <option value="az">A to Z</option>
                <option value="level">Hardest first</option>
                <option value="status">By status</option>
                <option value="due">Next review</option>
              </Select>
              {planDayList.length > 0 && <Button onClick={() => setCoreOnly((v) => !v)} aria-pressed={coreOnly} title="Hide the collocation patterns built around each term" className={cn(coreOnly && "border-accent bg-accent-soft text-accent-ink")}>Main terms</Button>}
              <Button onClick={() => setFavOnly((v) => !v)} aria-pressed={favOnly} className={cn(favOnly && "border-warn text-warn")}>
                <Star className={cn("size-4", favOnly && "fill-warn")} />Favourites
              </Button>
            </div>
            <div className="flex items-center justify-between text-[13px] text-muted">
              <span className="num">{filtered.length} shown</span>
              {filtersActive && <button onClick={clear} className="underline hover:text-fg">Clear filters</button>}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={<Search />} title="No matches" description="Nothing in your library fits these filters." actions={<Button onClick={clear}>Clear filters</Button>} />
          ) : (
            <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
              {filtered.slice(0, limit).map((i) => {
                const p = app.progress[i.id];
                return (
                  <li key={i.id} className="group border-b border-line last:border-b-0">
                    <div className="flex items-center gap-2 pr-2 hover:bg-surface-2/60">
                      <button onClick={() => setDetail(i)} className="grid min-w-0 flex-1 gap-x-4 gap-y-1 px-4 py-3.5 text-left sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_auto] sm:items-center">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="truncate text-lg font-semibold">{i.term}</span>
                            {i.ipa && <span className="ipa hidden shrink-0 text-[13px] text-subtle lg:inline">{i.ipa}</span>}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-subtle">
                            <span>{i.topic}</span>
                            {i.level && <span>· {i.level}</span>}
                            {i.day && <span>· Day {i.day}</span>}
                            <TypeBadgeInline type={i.type} />
                          </div>
                        </div>
                        <div className="min-w-0 sm:pr-2">
                          <p className="truncate text-sm text-muted">{i.translation}</p>
                          {i.synonyms.length > 0 && <p className="truncate text-xs text-subtle">≈ {i.synonyms.slice(0, 4).join(", ")}</p>}
                        </div>
                        <div className="flex items-center gap-3 sm:justify-end">
                          <StatusBadge status={p?.status ?? "new"} />
                          {p?.nextReview && p.status !== "new" && <span className="num hidden text-xs text-subtle xl:inline">{formatDue(p.nextReview)}</span>}
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center">
                        <Button variant="ghost" size="icon" onClick={() => actions.toggleFavorite(i.id)} aria-pressed={i.favorite} aria-label={i.favorite ? `Remove ${i.term} from favourites` : `Favourite ${i.term}`}>
                          <Star className={cn("size-4", i.favorite && "fill-warn text-warn")} />
                        </Button>
                        <Button variant="ghost" size="icon" className="hidden sm:inline-flex" onClick={() => setForm({ open: true, item: i })} aria-label={`Edit ${i.term}`}><Pencil className="size-4" /></Button>
                        <Button variant="ghost" size="icon" className="hidden sm:inline-flex" onClick={() => setDel(i)} aria-label={`Delete ${i.term}`}><Trash2 className="size-4" /></Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {filtered.length > limit && (
            <div className="mt-4 text-center">
              <Button onClick={() => setLimit((l) => l + PAGE)}>Show {Math.min(PAGE, filtered.length - limit)} more</Button>
            </div>
          )}
        </>
      )}

      <ItemFormDialog open={form.open} item={form.item} onClose={() => setForm({ open: false, item: null })} />
      <ItemDetailDialog
        item={detail}
        onClose={() => setDetail(null)}
        onEdit={(i) => { setDetail(null); setForm({ open: true, item: i }); }}
        onDelete={(i) => { setDetail(null); setDel(i); }}
      />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        title={`Delete “${del?.term}”?`}
        description="This removes the entry together with its review progress and your saved sentences for it. It cannot be undone."
        confirmLabel="Delete"
        danger
        onConfirm={() => { if (del) { actions.deleteItem(del.id); toast("Entry deleted"); } }}
      />
    </>
  );
}

function TypeBadgeInline({ type }: { type: VocabType }) {
  if (type === "word") return null;
  return <Badge className="h-5 px-2 text-[11px]">{TYPES.find((t) => t.value === type)?.label}</Badge>;
}
