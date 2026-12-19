import type { Locale } from "@/lib/i18n/config";

/*
 * Kursora teachers shown on /mentors. This is a team, not a marketplace: a teacher appears here only
 * after the Kursora administration has added and approved them. To add, change or remove a teacher,
 * edit MENTORS below; there is no public registration.
 */

export const SPECIALISMS = ["listening", "reading", "writing", "speaking"] as const;
export type Specialism = (typeof SPECIALISMS)[number];

export const TEACHING_LANGUAGES = ["en", "ru", "kk"] as const;
export type TeachingLanguage = (typeof TEACHING_LANGUAGES)[number];

export const LESSON_FORMATS = ["online", "offline"] as const;
export type LessonFormat = (typeof LESSON_FORMATS)[number];

/** Teacher-written text. English is required; a missing translation falls back to it. */
export type MentorText = { en: string; ru?: string; kk?: string };

export interface MentorReview {
  author: string;
  text: MentorText;
}

export interface Mentor {
  /** URL part: /mentors/<slug>. Lowercase letters, digits and hyphens. */
  slug: string;
  name: string;
  /** Path under public/, e.g. "/mentors/aigerim.jpg". Without one, initials are shown. */
  photo?: string;
  /** Set only after Kursora has checked the teacher's identity and IELTS certificate. */
  verified: boolean;
  ieltsScore: number;
  experienceYears: number;
  /** The highest target band the teacher prepares students for. */
  maxTarget: number;
  specialisms: Specialism[];
  languages: TeachingLanguage[];
  formats: LessonFormat[];
  /** Omit when the price is agreed individually. */
  pricePerLessonKzt?: number;
  lessonMinutes: number;
  bio: MentorText;
  approach: MentorText;
  /** Real reviews only, with the student's permission. Leave out until there are some. */
  reviews?: MentorReview[];
}

// Add approved teachers here. Example:
// {
//   slug: "first-last", name: "First L.", photo: "/mentors/first-last.jpg", verified: true,
//   ieltsScore: 8.5, experienceYears: 6, maxTarget: 8.5,
//   specialisms: ["writing", "speaking"], languages: ["en", "ru"], formats: ["online"],
//   pricePerLessonKzt: 7000, lessonMinutes: 60,
//   bio: { en: "…", ru: "…", kk: "…" }, approach: { en: "…", ru: "…", kk: "…" },
// },
export const MENTORS: Mentor[] = [];

export const findMentor = (slug: string) => MENTORS.find((m) => m.slug === slug);

export const mentorText = (text: MentorText, locale: Locale) => text[locale] || text.en;

/** Targets offered in the filter; the last one also covers 8.5 and 9. */
export const TARGET_OPTIONS = [6, 6.5, 7, 7.5, 8] as const;
export const EXPERIENCE_OPTIONS = [2, 5, 10] as const;
export const PRICE_OPTIONS = [5000, 8000, 12000] as const;

export interface MentorFilters {
  query: string;
  target: number | null;
  specialisms: Specialism[];
  language: TeachingLanguage | null;
  minExperience: number | null;
  maxPrice: number | null;
}

export const NO_FILTERS: MentorFilters = { query: "", target: null, specialisms: [], language: null, minExperience: null, maxPrice: null };

/** A teacher matches when they cover every chosen specialisation and meet each chosen limit. */
export function filterMentors(list: Mentor[], f: MentorFilters): Mentor[] {
  const q = f.query.trim().toLocaleLowerCase();
  return list.filter(
    (m) =>
      (!q || m.name.toLocaleLowerCase().includes(q)) &&
      (f.target === null || m.maxTarget >= f.target) &&
      f.specialisms.every((s) => m.specialisms.includes(s)) &&
      (f.language === null || m.languages.includes(f.language)) &&
      (f.minExperience === null || m.experienceYears >= f.minExperience) &&
      (f.maxPrice === null || (m.pricePerLessonKzt !== undefined && m.pricePerLessonKzt <= f.maxPrice)),
  );
}

/** Half bands from 4.0 to 9.0, for the request form. */
export const BAND_STEPS = Array.from({ length: 11 }, (_, i) => 4 + i * 0.5);
