import { SRS } from "./constants";
import { addDays, addMinutes, endOfToday } from "./dates";

const addHours = (d: Date, h: number) => addMinutes(d, h * 60);
import type { Progress, Rating, Status } from "./types";

/**
 * Transparent spaced repetition. Every rule is visible on the Settings page.
 *
 * - Again: due in 10 minutes. Interval shrinks to 30%. Two failures in a row
 *   send the word back to Learning with an interval of 0.
 * - Spiral: a learned word comes back after 3 h, then 4 h later, before day-long intervals start.
 * - Hard:  interval grows slowly (+1 day, or x1.2). First pass = 1 day.
 * - Easy:  interval x ease (starts 2.5). First pass = 3 days.
 * - Mastered once the interval reaches 21 days with 4+ successful reviews.
 */
export function newProgress(): Progress {
  return {
    status: "new",
    successes: 0,
    failures: 0,
    streakFails: 0,
    interval: 0,
    ease: SRS.startEase,
  };
}

export function statusFor(p: Pick<Progress, "interval" | "successes" | "streakFails">): Status {
  if (p.streakFails >= SRS.lapsesToLearning || p.interval < 1) return "learning";
  if (p.interval >= SRS.masteredDays && p.successes >= SRS.masteredSuccesses) return "mastered";
  return "review";
}

export function applyRating(prev: Progress | undefined, rating: Rating, now = new Date()): Progress {
  const p = prev ?? newProgress();
  const next: Progress = { ...p, lastReviewed: now.toISOString() };
  if (!next.learnedAt) next.learnedAt = now.toISOString();

  if (rating === "again") {
    next.failures += 1;
    next.streakFails += 1;
    next.ease = Math.max(SRS.minEase, +(p.ease - 0.2).toFixed(2));
    next.interval = next.streakFails >= SRS.lapsesToLearning ? 0 : Math.floor(p.interval * 0.3);
    next.nextReview = addMinutes(now, SRS.againMinutes).toISOString();
  } else if (p.interval < 1 && (p.step ?? 0) < SRS.stepHours.length) {
    // Same-day spiral: repeat again in a few hours before the first day-long interval.
    next.successes += 1;
    next.streakFails = 0;
    next.step = (p.step ?? 0) + 1;
    next.nextReview = addHours(now, SRS.stepHours[p.step ?? 0]).toISOString();
  } else {
    next.successes += 1;
    next.streakFails = 0;
    if (rating === "hard") {
      next.ease = Math.max(SRS.minEase, +(p.ease - 0.05).toFixed(2));
      next.interval = p.interval < 1 ? 1 : Math.max(p.interval + 1, Math.round(p.interval * 1.2));
    } else {
      next.ease = +(p.ease + 0.1).toFixed(2);
      next.interval = p.interval < 1 ? SRS.firstEasyDays : Math.round(p.interval * p.ease);
    }
    next.nextReview = addDays(now, next.interval).toISOString();
  }
  next.status = statusFor(next);
  return next;
}

/** First exposure through Learn mode: Learning, first review in a few hours. */
export function applyLearned(prev: Progress | undefined, now = new Date()): Progress {
  const p = prev ?? newProgress();
  return {
    ...p,
    status: p.status === "new" ? "learning" : p.status,
    learnedAt: p.learnedAt ?? now.toISOString(),
    nextReview: p.nextReview ?? addHours(now, SRS.stepHours[0]).toISOString(),
  };
}

export function isDue(p: Progress | undefined, now = new Date()): boolean {
  if (!p || p.status === "new" || !p.nextReview) return false;
  // Same-day repetitions are due at their exact time; day-long intervals are due any time that day.
  return new Date(p.nextReview) <= (p.interval < 1 ? now : endOfToday(now));
}

/** Preview of the interval each button would give, for button labels. */
export function previewInterval(p: Progress | undefined, rating: Rating): string {
  const next = applyRating(p, rating, new Date());
  if (rating === "again") return `${SRS.againMinutes} min`;
  if (next.interval < 1) return `${SRS.stepHours[p?.step ?? 0]} h`;
  return next.interval === 1 ? "1 day" : `${next.interval} days`;
}
