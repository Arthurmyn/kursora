"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Messages } from "@/lib/i18n/messages";

/** Skill scores shown in the example card. They are an illustration, not anyone's results. */
const SKILLS = [
  { name: "Listening", score: 8.0 },
  { name: "Reading", score: 7.5 },
  { name: "Speaking", score: 7.0 },
  { name: "Writing", score: 6.5 },
] as const;

const OVERALL = 7.5;
const START = 5.0;
const COUNT_DELAY_MS = 900;
const COUNT_MS = 1700;
const WAVE = [0.4, 0.7, 1, 0.55, 0.85, 0.5, 0.95, 0.65, 0.4, 0.8, 0.6, 1, 0.45, 0.75];

const at = (vars: Record<string, string | number>) => vars as CSSProperties;

/**
 * Animated product preview next to the headline: an overall band that counts up, skill bars that
 * fill, a recording waveform and a review counter. Decoration only, so assistive technology skips it;
 * the server renders the final numbers, and visitors who reduce motion keep them.
 */
export function HeroVisual({ t }: { t: Messages["chips"] }) {
  const number = useRef<HTMLSpanElement>(null);

  // Runs before paint on the client so the final number never flashes before the count-up starts.
  useLayoutEffect(() => {
    const el = number.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.textContent = START.toFixed(1);
    let frame = 0;
    const timer = window.setTimeout(() => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / COUNT_MS);
        const eased = 1 - Math.pow(1 - k, 3);
        // Bands move in half steps, like the real scale.
        el.textContent = (Math.round((START + (OVERALL - START) * eased) * 2) / 2).toFixed(1);
        if (k < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, COUNT_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      el.textContent = OVERALL.toFixed(1);
    };
  }, []);

  return (
    <div className="visual" aria-hidden="true">
      <div className="aurora" />

      <div className="vpos vpos--card appear appear--pop" style={at({ "--d": "0.5s" })}>
        <div className="vcard">
          <div className="vcard__top">
            <div className="vring">
              <svg viewBox="0 0 44 44">
                <circle cx="22" cy="22" r="18" pathLength="100" className="vring__track" />
                <circle cx="22" cy="22" r="18" pathLength="100" className="vring__fill" />
              </svg>
              <span ref={number} className="vring__num num">{OVERALL.toFixed(1)}</span>
            </div>
            <div>
              <p className="vlabel">{t.overall}</p>
              <p className="vtitle">{t.band}</p>
            </div>
          </div>

          <ul className="vskills">
            {SKILLS.map((s, i) => (
              <li key={s.name}>
                <span className="vskills__name">{s.name}</span>
                <span className="vbar" style={at({ "--w": `${(s.score / 9) * 100}%`, "--i": i })}><span /></span>
                <span className="vskills__val num">{s.score.toFixed(1)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="vpos vpos--due appear appear--pop" style={at({ "--d": "1.1s" })}>
        <div className="vchip vchip--due" style={at({ "--f": "-2s" })}>
          <span className="vstack"><span /><span /><span /></span>
          <div>
            <p className="vlabel">{t.due}</p>
            <p className="vbig num">24</p>
          </div>
        </div>
      </div>

      <div className="vpos vpos--speak appear appear--pop" style={at({ "--d": "1.3s" })}>
        <div className="vchip vchip--speak" style={at({ "--f": "-5s" })}>
          <p className="vlabel"><span className="vrec" />{t.speaking}</p>
          <p className="vrow"><span className="vbig num">132</span><span className="vunit">{t.wpm}</span></p>
          <span className="vwave">
            {WAVE.map((h, i) => (
              <span key={i} style={at({ "--h": h, "--i": i })} />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
