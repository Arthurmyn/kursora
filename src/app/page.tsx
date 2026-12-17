import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Lora } from "next/font/google";
import { ArrowRight, BookOpen, ClipboardCheck, Headphones, Layers, Mic, PenLine, Plus } from "lucide-react";
import { LandingFrame } from "@/components/landing/landing-frame";
import { HeroVisual } from "@/components/landing/hero-visual";
import { PlanCards } from "@/components/access/payment";
import { getLocale } from "@/lib/i18n/server";
import { messages } from "@/lib/i18n/messages";
import "./landing.css";

// The accent face of the headline. It carries Cyrillic, including the Kazakh letters, so the
// emphasised words look the same in every language.
const display = Lora({ weight: ["500"], style: ["italic"], subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "Kursora · Personal IELTS trainer" },
  description:
    "Build your own IELTS vocabulary with spaced repetition and practise Listening, Reading, Writing and Speaking on full tests, with a weekly plan that tells you what to do next.",
  openGraph: {
    title: "Kursora · Personal IELTS trainer",
    description: "Your own IELTS vocabulary with spaced repetition, full skill tests and a weekly study plan.",
    type: "website",
  },
};

const delay = (s: number, extra?: CSSProperties) => ({ "--d": `${s}s`, ...extra }) as CSSProperties;

const FEATURE_ICONS = [Layers, Headphones, BookOpen, PenLine, Mic, ClipboardCheck];

export default async function LandingPage() {
  const locale = await getLocale();
  const t = messages[locale];
  const [l1a, l1em, l1b] = t.hero.line1;
  const [ledeA, ledeMark, ledeB] = t.hero.lede;

  return (
    <div className={display.variable} lang={locale}>
      <LandingFrame locale={locale}>
        <main className="hero" id="top">
          <div className="hero-copy">
            <div className="badge appear appear--pop" style={delay(0.15)}>
              <svg className="badge-star" width="17" height="19" viewBox="0 0 24 24" fill="#3745ff" aria-hidden="true">
                <path d="M12 2.6C12.55 2.6 12.88 3.15 13.08 4.7c.62 4.7 1.52 5.6 6.22 6.22 1.55.2 2.1.53 2.1 1.08s-.55.88-2.1 1.08c-4.7.62-5.6 1.52-6.22 6.22-.2 1.55-.53 2.1-1.08 2.1s-.88-.55-1.08-2.1c-.62-4.7-1.52-5.6-6.22-6.22C3.15 12.88 2.6 12.55 2.6 12s.55-.88 2.1-1.08c4.7-.62 5.6-1.52 6.22-6.22C11.12 3.15 11.45 2.6 12 2.6Z" />
              </svg>
              <span>{t.hero.badge}</span>
            </div>

            <h1>
              <span className="headline-line">
                <span className="headline-inner appear appear--mask" style={delay(0.3)}>
                  {l1a}<em>{l1em}</em>{l1b}
                </span>
              </span>
              <span className="headline-line">
                <span className="headline-inner appear appear--mask" style={delay(0.48)}>
                  {t.hero.line2}
                </span>
              </span>
            </h1>

            <p className="lede appear appear--soft" style={delay(0.7, { animationDuration: "1.25s" })}>
              {ledeA}<mark>{ledeMark}</mark>{ledeB}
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
            <p className="section-more">
              <a href="/pricing">{t.pricingTeaser.more}<ArrowRight aria-hidden="true" /></a>
            </p>
          </section>

          <section className="section section--narrow" id="faq" aria-labelledby="faq-title">
            <h2 id="faq-title" className="section-title">{t.faq.title}</h2>
            <div className="faq">
              {t.faq.items.map((f) => (
                <details key={f.q} className="faq-item">
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="section">
            <div className="final-cta">
              <h2>{t.final.title}</h2>
              <p>{t.final.sub}</p>
              <a href="/signup" className="btn btn-light">{t.final.cta}</a>
            </div>
          </section>
        </div>
      </LandingFrame>
    </div>
  );
}
