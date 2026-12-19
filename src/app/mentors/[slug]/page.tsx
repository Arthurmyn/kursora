import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, MonitorSmartphone } from "lucide-react";
import { LandingFrame } from "@/components/landing/landing-frame";
import { MentorAvatar, MentorStatus, Tags, formatScore, mentorPrice } from "@/components/mentors/mentor-bits";
import { buttonClass } from "@/components/ui/button";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
import { findMentor, mentorText } from "@/lib/mentors";
import "../../landing.css";

export async function generateMetadata({ params }: PageProps<"/mentors/[slug]">): Promise<Metadata> {
  const mentor = findMentor((await params).slug);
  if (!mentor) return {};
  const locale = await getLocale();
  return { title: mentor.name, description: mentorText(mentor.bio, locale) };
}

export default async function MentorProfilePage({ params }: PageProps<"/mentors/[slug]">) {
  const mentor = findMentor((await params).slug);
  if (!mentor) notFound();
  const locale = await getLocale();
  const t = messages[locale].mentors;

  return (
    <div lang={locale}>
      <LandingFrame locale={locale} scroll>
        <main id="top" className="mx-auto w-full max-w-6xl px-5 pb-16 pt-6">
          <Link href="/mentors" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
            <ArrowLeft className="size-4" aria-hidden="true" />{t.back}
          </Link>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
            <article className="rounded-[20px] border border-line bg-surface p-6 sm:p-8">
              <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <MentorAvatar mentor={mentor} size={128} />
                <div>
                  <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.03em]">{mentor.name}</h1>
                  <div className="mt-2"><MentorStatus mentor={mentor} t={t} /></div>
                  <p className="num mt-3 text-[15px] text-muted">
                    <span className="font-semibold text-fg">{t.ielts(formatScore(mentor.ieltsScore))}</span> · {t.years(mentor.experienceYears)}
                  </p>
                </div>
              </header>

              <section className="mt-8">
                <h2 className="text-[17px] font-semibold">{t.about}</h2>
                <p className="mt-2 leading-relaxed text-muted">{mentorText(mentor.bio, locale)}</p>
              </section>
              <section className="mt-6">
                <h2 className="text-[17px] font-semibold">{t.approach}</h2>
                <p className="mt-2 leading-relaxed text-muted">{mentorText(mentor.approach, locale)}</p>
              </section>
              <section className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <h2 className="text-[15px] font-semibold">{t.specialism}</h2>
                  <div className="mt-2"><Tags items={mentor.specialisms.map((s) => t.specialisms[s])} /></div>
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold">{t.language}</h2>
                  <div className="mt-2"><Tags items={mentor.languages.map((l) => t.languages[l])} /></div>
                </div>
              </section>

              {mentor.reviews && mentor.reviews.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-[17px] font-semibold">{t.reviews}</h2>
                  <ul className="mt-3 space-y-3">
                    {mentor.reviews.map((r) => (
                      <li key={r.author} className="rounded-2xl bg-surface-2 p-4">
                        <p className="text-sm leading-relaxed">{mentorText(r.text, locale)}</p>
                        <p className="mt-2 text-[13px] font-medium text-muted">{r.author}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </article>

            <aside className="rounded-[20px] border border-line bg-surface p-6 lg:sticky lg:top-24">
              <p className="num text-2xl font-semibold tracking-[-0.02em]">{mentorPrice(mentor, t)}</p>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                <li className="flex items-center gap-2"><MonitorSmartphone className="size-4 text-subtle" aria-hidden="true" />{t.formatLabel}: {mentor.formats.map((f) => t.formats[f]).join(", ")}</li>
                <li className="flex items-center gap-2"><Clock className="size-4 text-subtle" aria-hidden="true" />{t.years(mentor.experienceYears)}</li>
              </ul>
              <Link href={`/mentors/${mentor.slug}/request`} className={buttonClass("primary", "lg", "mt-5 w-full")}>{t.request}</Link>
            </aside>
          </div>
        </main>
      </LandingFrame>
    </div>
  );
}
