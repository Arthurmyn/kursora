import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Bad_Script } from "next/font/google";
import { ArrowRight, BookOpen, ClipboardCheck, Headphones, Layers, Mic, PenLine, Plus, GraduationCap } from "lucide-react";
import { LandingFrame } from "@/components/landing/landing-frame";
import { HeroVisual } from "@/components/landing/hero-visual";
import { UsedBy } from "@/components/landing/used-by";
import { PlanAssurances, PlanCards } from "@/components/access/payment";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
import Link from "next/link";
import "./landing.css";

// The accent face of the headline. It carries Cyrillic, including the Kazakh letters, so the
// emphasised words look the same in every language.
const display = Bad_Script({ weight: "400", subsets: ["latin", "cyrillic"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "Kursora · Personal IELTS trainer" },
  description:
    "An online platform for IELTS preparation with vocabulary learning, practice tests, and a personalised study plan.",
  openGraph: {
    title: "Kursora · Personal IELTS trainer",
    description: "Vocabulary learning, practice tests and a personalised study plan for IELTS.",
    type: "website",
  },
};

const delay = (s: number, extra?: CSSProperties) => ({ "--d": `${s}s`, ...extra }) as CSSProperties;

const FEATURE_ICONS = [Layers, Headphones, BookOpen, PenLine, Mic, ClipboardCheck];

export default async function LandingPage() {
  const locale = await getLocale();
  const t = messages[locale];
  const [l1a, l1em, l1b] = t.hero.line1;

  return (
    <div className={display.variable} lang={locale}>
      <LandingFrame locale={locale}>
        <main className="hero" id="top">
          <div className="hero-copy">
            <h1>
              <span className="headline-line">
                <span className="headline-inner appear appear--mask" style={delay(0.3)}>
                  {l1a}
                </span>
              </span>
              <span className="headline-line">
                <span className="headline-inner appear appear--mask" style={delay(0.48)}>
                  <em>{l1em}</em>{l1b} {t.hero.line2}
                </span>
              </span>
            </h1>

            <p className="lede appear appear--soft" style={delay(0.7, { animationDuration: "1.25s" })}>
              {t.hero.lede}
            </p>

            <div className="hero-actions">
              <a href="/signup" className="btn btn-solid appear appear--btn" style={delay(0.85)}>
                {t.hero.primary}
              </a>
              <a href="/pricing" className="btn btn-ghost hero-ghost appear appear--side" style={delay(0.98)}>
                {t.hero.secondary}
              </a>
            </div>
          </div>

          <HeroVisual t={t.chips} />
        </main>

        <div className="sections">
          <div className="sections-bg" aria-hidden="true">
            <span /><span /><span /><span />
          </div>
          <section className="section" id="features" aria-labelledby="features-title">
            <p className="kicker">{t.features.kicker}</p>
            <h2 id="features-title" className="section-title">{t.features.title}</h2>
            <p className="section-sub">{t.features.sub}</p>
            <ul className="feature-grid">
              {t.features.items.map((f, i) => {
                const Icon = FEATURE_ICONS[i];
                return (
                  <li key={f.title} className="feature-card">
                    <span className="feature-icon"><Icon aria-hidden="true" /></span>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="section" id="how" aria-labelledby="how-title">
            <p className="kicker">{t.how.kicker}</p>
            <h2 id="how-title" className="section-title">{t.how.title}</h2>
            <ol className="steps">
              {t.how.steps.map((s, i) => (
                <li key={s.title} className="step">
                  <span className="step-num num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="section" aria-labelledby="memory-title">
            <p className="kicker">{t.memory.kicker}</p>
            <h2 id="memory-title" className="section-title">{t.memory.title}</h2>
            <p className="section-sub">{t.memory.sub}</p>
            <div className="memory-grid">
              <div className="panel">
                <ol className="timeline">
                  {t.memory.steps.map((s, i) => (
                    <li key={s} className={i === 0 ? "timeline-step is-start" : "timeline-step"}>
                      <span className="timeline-dot" aria-hidden="true">{i === 0 ? <Plus /> : null}</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="panel">
                <h3 className="panel-title">{t.memory.weekTitle}</h3>
                <ul className="pairs">
                  {t.memory.week.map(([a, b]) => (
                    <li key={a} className="pair">
                      <span className="pair-skill">{a}</span>
                      <ArrowRight aria-hidden="true" className="pair-arrow" />
                      <span className="pair-skill pair-skill--out">{b}</span>
                    </li>
                  ))}
                </ul>
                <p className="panel-text">{t.memory.weekText}</p>
              </div>
            </div>
          </section>

          <section className="section" id="pricing" aria-labelledby="pricing-title">
            <p className="kicker">{t.pricingTeaser.kicker}</p>
            <h2 id="pricing-title" className="section-title">{t.pricingTeaser.title}</h2>
            <p className="section-sub">{t.pricingTeaser.sub}</p>
            <div className="pricing-cards"><PlanCards /></div>
            <div className="pricing-assure">
              <PlanAssurances />
            </div>
            <p className="section-more">
              <a href="/pricing">{t.pricingTeaser.more}<ArrowRight aria-hidden="true" /></a>
            </p>
            <UsedBy title={t.pricingTeaser.usedBy} note={t.pricingTeaser.usedByNote} />
          </section>

          <section className="section section--narrow" id="faq" aria-labelledby="faq-title">
            <h2 id="faq-title" className="section-title">{t.faq.title}</h2>
            <div className="faq">
              {t.faq.items.map((f) => (
                <details key={f.q} className="faq-item">
                  <summary>{f.q}</summary>
                  <div className="faq-body"><p>{f.a}</p></div>
                </details>
              ))}
            </div>
          </section>

          <section className="section">
            <div className="final-cta">
              <span className="final-cta__icon" aria-hidden="true"><GraduationCap /></span>
              <div className="final-cta__copy">
                <h2>{t.final.title}</h2>
                <p>{t.final.sub}</p>
              </div>
              <Link href="/mentors" className="final-cta__btn">{t.final.cta}<ArrowRight aria-hidden="true" /></Link>
            </div>
          </section>
        </div>
      </LandingFrame>
    </div>
  );
}
