import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Lora } from "next/font/google";
import { ArrowRight, BookOpen, ClipboardCheck, Headphones, Layers, Mic, PenLine, Plus } from "lucide-react";
import { LandingFrame } from "@/components/landing/landing-frame";
import { ScoreChips } from "@/components/landing/score-chips";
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
        <section className="first-screen" id="top">
          <ScoreChips t={t.chips} />
          <main className="hero">
            <div className="hero-copy">
              <div className="badge appear appear--pop" style={delay(0.22)}>
                <svg className="badge-star" width="17" height="19" viewBox="0 0 24 24" fill="#3745ff" aria-hidden="true">
                  <path d="M12 2.6C12.55 2.6 12.88 3.15 13.08 4.7c.62 4.7 1.52 5.6 6.22 6.22 1.55.2 2.1.53 2.1 1.08s-.55.88-2.1 1.08c-4.7.62-5.6 1.52-6.22 6.22-.2 1.55-.53 2.1-1.08 2.1s-.88-.55-1.08-2.1c-.62-4.7-1.52-5.6-6.22-6.22C3.15 12.88 2.6 12.55 2.6 12s.55-.88 2.1-1.08c4.7-.62 5.6-1.52 6.22-6.22C11.12 3.15 11.45 2.6 12 2.6Z" />
                </svg>
                <span>{t.hero.badge}</span>
              </div>

              <h1>
                <span className="headline-line">
                  <span className="headline-inner appear appear--mask" style={delay(0.42)}>
                    {l1a}<em>{l1em}</em>{l1b}
                  </span>
                </span>
                <span className="headline-line">
                  <span className="headline-inner appear appear--mask" style={delay(0.62)}>
                    {t.hero.line2}
                  </span>
                </span>
              </h1>

              <p className="lede appear appear--soft" style={delay(0.82, { animationDuration: "1.25s" })}>
                {ledeA}<mark>{ledeMark}</mark>{ledeB}
              </p>

              <div className="trainer-pillars appear appear--soft" style={delay(0.9)}>
                {t.hero.pillars.map(([k, v], i) => (
                  <span key={k}>
                    {i > 0 && <span className="pillar-sep" aria-hidden="true">·&nbsp;&nbsp;</span>}
                    <strong>{k}</strong> {v}
                  </span>
                ))}
              </div>

              <div className="hero-actions">
                <a href="/signup" className="btn btn-solid appear appear--btn" style={delay(0.96)}>
                  {t.hero.primary}
                </a>
                <a href="/pricing" className="btn btn-ghost hero-ghost appear appear--side" style={delay(1.1)}>
                  {t.hero.secondary}
                </a>
              </div>
            </div>
          </main>

          <div className="stats">
            {t.hero.stats.map((s, i) => (
              <div key={i} className="stat appear appear--stat" style={delay(1.12 + i * 0.16)}>
                <StatIcon index={i} />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </section>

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

function StatIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg className="stat-icon" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="pill-left" x1="3" y1="2" x2="14" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3745ff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#2531d6" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="pill-right" x1="3" y1="2" x2="14" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f1013" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#3745ff" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <rect x="3.4" y="2.6" width="7.2" height="18.8" rx="3.6" fill="url(#pill-left)" />
        <rect x="13.4" y="2.6" width="7.2" height="18.8" rx="3.6" fill="url(#pill-right)" />
        <rect x="9.2" y="10.9" width="5.6" height="2.2" rx="1.1" fill="#0f1013" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg className="stat-icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="6.2" fill="#3745ff" />
        <path d="M12 7.1v7.4M8.15 12.35L12 16.2l3.85-3.85" fill="none" stroke="#ffffff" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg className="stat-icon stat-icon-wide" viewBox="0 0 40 22" aria-hidden="true">
      <circle cx="10.2" cy="11" r="9.2" fill="#0f1013" />
      <polygon points="6.6,10.4 7.7,7.0 9.8,9.4" fill="#ffffff" />
      <polygon points="13.8,10.4 12.7,7.0 10.6,9.4" fill="#ffffff" />
      <ellipse cx="10.2" cy="12.1" rx="4.15" ry="3.7" fill="#ffffff" />
      <circle cx="8.7" cy="11.8" r="0.7" fill="#0f1013" />
      <circle cx="11.7" cy="11.8" r="0.7" fill="#0f1013" />
      <circle cx="20.2" cy="11" r="9.2" fill="#ffffff" stroke="#c3cbdb" strokeWidth="1" />
      <circle cx="17.8" cy="9.6" r="1.7" fill="#0f1013" />
      <circle cx="22.6" cy="9.6" r="1.7" fill="#0f1013" />
      <ellipse cx="20.2" cy="11.6" rx="1.25" ry="0.9" fill="#0f1013" />
      <path d="M17.5 13.6q2.7 2.2 5.4 0" fill="none" stroke="#0f1013" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="30.2" cy="11" r="9.2" fill="#3745ff" />
      <text x="30.2" y="15.1" fontSize="12.5" fontWeight="700" fontFamily="Inter, system-ui, -apple-system, sans-serif" textAnchor="middle" fill="#ffffff">
        k
      </text>
    </svg>
  );
}
