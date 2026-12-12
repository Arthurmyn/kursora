import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import { LandingFrame, type LandingLink } from "@/components/landing/landing-frame";
import "./landing.css";

const display = Instrument_Serif({ weight: "400", style: "italic", subsets: ["latin"], variable: "--font-display", display: "swap" });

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

// Links into the platform are plain anchors: /app has its own layout, so a full load is expected.
const NAV: LandingLink[] = [
  { href: "/app/learn", label: "Vocabulary" },
  { href: "/app/listening", label: "Listening" },
  { href: "/app/speaking", label: "Speaking" },
  { href: "/app/mock", label: "Mock test" },
];
const LEVEL_CHECK = "/app/profile/level-check";

const delay = (s: number, extra?: CSSProperties) => ({ "--d": `${s}s`, ...extra }) as CSSProperties;

export default function LandingPage() {
  return (
    <div className={display.variable}>
      <LandingFrame nav={NAV} cta={{ href: "/app", label: "Open Kursora" }}>
        <main className="hero" id="top">
          <div className="hero-copy">
            <div className="badge appear appear--pop" style={delay(0.22)}>
              <svg className="badge-star" width="17" height="19" viewBox="0 0 24 24" fill="#3745ff" aria-hidden="true">
                <path d="M12 2.6C12.55 2.6 12.88 3.15 13.08 4.7c.62 4.7 1.52 5.6 6.22 6.22 1.55.2 2.1.53 2.1 1.08s-.55.88-2.1 1.08c-4.7.62-5.6 1.52-6.22 6.22-.2 1.55-.53 2.1-1.08 2.1s-.88-.55-1.08-2.1c-.62-4.7-1.52-5.6-6.22-6.22C3.15 12.88 2.6 12.55 2.6 12s.55-.88 2.1-1.08c4.7-.62 5.6-1.52 6.22-6.22C11.12 3.15 11.45 2.6 12 2.6Z" />
              </svg>
              <span>Personal IELTS trainer · Academic &amp; General Training</span>
            </div>

            <h1>
              <span className="headline-line">
                <span className="headline-inner appear appear--mask" style={delay(0.42)}>
                  Reach your target <em>IELTS band</em>
                </span>
              </span>
              <span className="headline-line">
                <span className="headline-inner appear appear--mask" style={delay(0.62)}>
                  with structured daily practice.
                </span>
              </span>
            </h1>

            <p className="lede appear appear--soft" style={delay(0.82, { animationDuration: "1.25s" })}>
              Build your own IELTS vocabulary with <mark>spaced repetition</mark> and practise all four skills on
              full tests, with a weekly plan that tells you what to do next.
            </p>

            <div className="trainer-pillars appear appear--soft" style={delay(0.9)}>
              <span><strong>Speaking:</strong> record answers, see pace, fillers and pauses</span>
              <span className="pillar-sep" aria-hidden="true">·</span>
              <span><strong>Writing:</strong> Task 1 &amp; 2 practice</span>
              <span className="pillar-sep" aria-hidden="true">·</span>
              <span><strong>Reading &amp; Listening:</strong> full tests with a band score</span>
            </div>

            <div className="hero-actions">
              <a href={LEVEL_CHECK} className="btn btn-solid appear appear--btn" style={delay(0.96)}>
                Take the level check
              </a>
              <a href="/app" className="btn btn-ghost hero-ghost appear appear--side" style={delay(1.1)}>
                Explore the platform
              </a>
            </div>
          </div>
        </main>

        <footer className="stats">
          <div className="stat appear appear--stat" style={delay(1.12)}>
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
            <span>New words come back after 3 hours, 4 hours, then days</span>
          </div>

          <div className="stat appear appear--stat" style={delay(1.28)}>
            <svg className="stat-icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="6.2" fill="#3745ff" />
              <path d="M12 7.1v7.4M8.15 12.35L12 16.2l3.85-3.85" fill="none" stroke="#ffffff" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Each week pairs Listening with Speaking and Reading with Writing</span>
          </div>

          <div className="stat appear appear--stat" style={delay(1.44)}>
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
            <span>Full mock test across all four skills</span>
          </div>
        </footer>
      </LandingFrame>
    </div>
  );
}
