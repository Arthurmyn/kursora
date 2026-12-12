import type { CSSProperties } from "react";
import type { Messages } from "@/lib/i18n/messages";

const at = (d: number, float: number) => ({ "--d": `${d}s`, "--float-d": `${float}s` }) as CSSProperties;

/**
 * Floating example cards around the hero: what a Listening result, a Speaking take and today's
 * review look like inside the trainer. Decoration only, hidden from assistive technology; the
 * numbers are an illustration, not anyone's results.
 */
export function ScoreChips({ t }: { t: Messages["chips"] }) {
  return (
    <div className="chips" aria-hidden="true">
      <div className="chip-pos chip-pos--listening appear appear--pop" style={at(1.2, 0)}>
        <div className="chip">
          <p className="chip-label">{t.listening}</p>
          <p className="chip-row">
            <span className="chip-big num">8.0</span>
            <span className="chip-unit">{t.band}</span>
          </p>
          <span className="chip-bar"><span style={{ width: "90%" }} /></span>
          <p className="chip-meta num">{t.correct}</p>
        </div>
      </div>

      <div className="chip-pos chip-pos--overall appear appear--pop" style={at(1.35, -2.2)}>
        <div className="chip chip--ring">
          <svg viewBox="0 0 44 44" className="score-ring">
            <circle cx="22" cy="22" r="18" className="score-ring__track" />
            <circle cx="22" cy="22" r="18" className="score-ring__fill" pathLength="9" strokeDasharray="7.5 9" />
          </svg>
          <div>
            <p className="chip-label">{t.overall}</p>
            <p className="chip-big num">7.5</p>
          </div>
        </div>
      </div>

      <div className="chip-pos chip-pos--speaking appear appear--pop" style={at(1.5, -4.1)}>
        <div className="chip">
          <p className="chip-label">
            <span className="rec-dot" />
            {t.speaking}
          </p>
          <p className="chip-row">
            <span className="chip-big num">132</span>
            <span className="chip-unit">{t.wpm}</span>
          </p>
          <span className="wave">
            {[5, 9, 14, 8, 12, 17, 10, 6, 13, 9, 15, 7].map((h, i) => (
              <span key={i} style={{ height: h }} />
            ))}
          </span>
          <p className="chip-meta">{t.fillers}</p>
        </div>
      </div>

      <div className="chip-pos chip-pos--due appear appear--pop" style={at(1.65, -1.3)}>
        <div className="chip chip--due">
          <span className="due-cards"><span /><span /><span /></span>
          <div>
            <p className="chip-label">{t.due}</p>
            <p className="chip-big num">24</p>
          </div>
        </div>
      </div>

      <div className="chip-pos chip-pos--writing appear appear--pop" style={at(1.8, -3.4)}>
        <div className="chip chip--writing">
          <p className="chip-label">{t.writing}</p>
          <p className="chip-row">
            <span className="chip-big num">6.5</span>
            <span className="chip-unit">{t.words}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
