"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, SearchX, SlidersHorizontal, UsersRound } from "lucide-react";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { useLocale, useT } from "@/lib/i18n/client";
import { formatKzt } from "@/lib/site";
import {
  EXPERIENCE_OPTIONS, MENTORS, NO_FILTERS, PRICE_OPTIONS, SPECIALISMS, TARGET_OPTIONS, TEACHING_LANGUAGES,
  filterMentors, mentorText, type Mentor, type MentorFilters, type TeachingLanguage,
} from "@/lib/mentors";
import { MentorAvatar, MentorStatus, Tags, formatScore, mentorPrice } from "./mentor-bits";

const PAGE_SIZE = 6;
const ANY = "";

/** Searchable, filterable grid of Kursora teachers. The list is static, so there is no loading state. */
export function MentorCatalogue() {
  const t = useT().mentors;
  const [filters, setFilters] = useState<MentorFilters>(NO_FILTERS);
  const [shown, setShown] = useState(PAGE_SIZE);
  // On phones the filters fold away behind a button so the teachers stay in view.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const results = useMemo(() => filterMentors(MENTORS, filters), [filters]);
  const active = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const activeCount =
    [filters.target, filters.language, filters.minExperience, filters.maxPrice].filter((v) => v !== null).length + filters.specialisms.length;

  const update = (patch: Partial<MentorFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setShown(PAGE_SIZE);
  };
  const num = (v: string) => (v === ANY ? null : Number(v));

  // No approved teachers yet: filters would have nothing to work on.
  if (MENTORS.length === 0) {
    return (
      <div className="mt-8">
        <EmptyState
          icon={<UsersRound />}
          title={t.noneYet}
          description={t.noneYetText}
          actions={<Link href="/tools" className={buttonClass("primary", "md")}>{t.noneYetCta}</Link>}
        />
      </div>
    );
  }

  return (
    <>

      <section aria-label={t.filtersLabel} className="mt-6 rounded-[20px] border border-line bg-surface p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label={t.search} htmlFor="mentor-search" className="sm:col-span-2 lg:col-span-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <Input id="mentor-search" type="search" value={filters.query} placeholder={t.searchPlaceholder} className="pl-9!" onChange={(e) => update({ query: e.target.value })} />
            </div>
          </Field>
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="mentor-filters"
            onClick={() => setFiltersOpen((o) => !o)}
            className={buttonClass("secondary", "md", "sm:hidden")}
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            {t.filtersLabel}{activeCount > 0 && <span className="num rounded-full bg-accent px-1.5 text-[12px] text-accent-fg">{activeCount}</span>}
          </button>
          <div id="mentor-filters" className={`contents ${filtersOpen ? "" : "max-sm:hidden"}`}>
          <Field label={t.target} htmlFor="mentor-target">
            <Select id="mentor-target" value={filters.target === null ? ANY : String(filters.target)} onChange={(e) => update({ target: num(e.target.value) })}>
              <option value={ANY}>{t.any}</option>
              {TARGET_OPTIONS.map((b) => <option key={b} value={String(b)}>{b === 8 ? "8.0+" : formatScore(b)}</option>)}
            </Select>
          </Field>
          <Field label={t.language} htmlFor="mentor-language">
            <Select id="mentor-language" value={filters.language ?? ANY} onChange={(e) => update({ language: (e.target.value || null) as TeachingLanguage | null })}>
              <option value={ANY}>{t.any}</option>
              {TEACHING_LANGUAGES.map((l) => <option key={l} value={l}>{t.languages[l]}</option>)}
            </Select>
          </Field>
          <Field label={t.experience} htmlFor="mentor-experience">
            <Select id="mentor-experience" value={filters.minExperience === null ? ANY : String(filters.minExperience)} onChange={(e) => update({ minExperience: num(e.target.value) })}>
              <option value={ANY}>{t.any}</option>
              {EXPERIENCE_OPTIONS.map((y) => <option key={y} value={String(y)}>{t.yearsPlus(y)}</option>)}
            </Select>
          </Field>
          <Field label={t.price} htmlFor="mentor-price">
            <Select id="mentor-price" value={filters.maxPrice === null ? ANY : String(filters.maxPrice)} onChange={(e) => update({ maxPrice: num(e.target.value) })}>
              <option value={ANY}>{t.any}</option>
              {PRICE_OPTIONS.map((p) => <option key={p} value={String(p)}>{t.upTo(formatKzt(p))}</option>)}
            </Select>
          </Field>
          </div>
        </div>

        <fieldset className={`mt-4 ${filtersOpen ? "" : "max-sm:hidden"}`}>
          <legend className="text-[13px] font-medium text-muted">{t.specialism}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SPECIALISMS.map((s) => {
              const on = filters.specialisms.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => update({ specialisms: on ? filters.specialisms.filter((x) => x !== s) : [...filters.specialisms, s] })}
                  className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors ${on ? "border-accent bg-accent text-accent-fg" : "border-line-strong bg-surface text-fg hover:border-subtle"}`}
                >
                  {t.specialisms[s]}
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">{t.results(results.length)}</p>
        {active && <Button variant="ghost" size="sm" onClick={() => update(NO_FILTERS)}>{t.reset}</Button>}
      </div>

      {results.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={<SearchX />} title={t.empty} description={t.emptyText} actions={<Button onClick={() => update(NO_FILTERS)}>{t.reset}</Button>} />
        </div>
      ) : (
        <>
          <ul className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, shown).map((m) => <MentorCard key={m.slug} mentor={m} />)}
          </ul>
          {shown < results.length && (
            <div className="mt-8 flex justify-center">
              <Button onClick={() => setShown((n) => n + PAGE_SIZE)}>{t.loadMore}</Button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function MentorCard({ mentor }: { mentor: Mentor }) {
  const t = useT().mentors;
  const locale = useLocale();
  return (
    <li data-reveal className="flex flex-col rounded-[20px] border border-line bg-surface p-5 shadow-[0_1px_2px_rgb(15_16_19/0.04)] transition-shadow hover:shadow-[0_18px_40px_-28px_rgb(15_16_19/0.35)]">
      <div className="flex items-start gap-4">
        <MentorAvatar mentor={mentor} size={64} />
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{mentor.name}</h2>
          <div className="mt-1"><MentorStatus mentor={mentor} t={t} /></div>
          <p className="num mt-2 text-[13.5px] text-muted">
            <span className="font-semibold text-fg">{t.ielts(formatScore(mentor.ieltsScore))}</span> · {t.years(mentor.experienceYears)}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <Tags items={mentor.specialisms.map((s) => t.specialisms[s])} />
        <p className="text-[13px] text-subtle">{mentor.languages.map((l) => t.languages[l]).join(" · ")}</p>
      </div>

      <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{mentorText(mentor.bio, locale)}</p>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        <p className="num text-[15px] font-semibold">{mentorPrice(mentor, t)}</p>
        <Link href={`/mentors/${mentor.slug}`} className={buttonClass("primary", "md")} aria-label={`${t.viewProfile}: ${mentor.name}`}>
          {t.viewProfile}
        </Link>
      </div>
    </li>
  );
}
