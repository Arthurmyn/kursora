/**
 * Business details shown on the public pages. Fill in the empty strings before launch:
 * an empty value hides the line it belongs to instead of showing a placeholder.
 */
export const SITE = {
  name: "Kursora",
  url: "https://thekursora.vercel.app",
  /** Full name of the person responsible for the personal data (the operator), as in an ID document. */
  operatorName: "",
  /** Email for privacy requests and support. */
  contactEmail: "arthurmynn@gmail.com",
  /** Telegram username for payment receipts and support, without @. */
  telegram: "",
  /** Phone number linked to Kaspi for transfers, e.g. "+7 700 000 00 00". */
  kaspiPhone: "",
  /** Name the payer sees in Kaspi when entering the phone number, e.g. "Arman A.". */
  kaspiRecipient: "",
} as const;

/** Version shown on the policy and stored with each consent. Consent is asked once, at sign-up; a new version does not ask again. */
export const PRIVACY_VERSION = "2026-12-19";
export const PRIVACY_UPDATED = "19 декабря 2026 г.";

export interface Plan {
  id: "1m" | "3m" | "12m";
  months: number;
  priceKzt: number;
  days: number;
  /** Marked as the best value; its label and note come from the translations (i18n/messages.tsx). */
  best?: boolean;
}

/** Half of the market reference price (11 990 ₸ / 16 990 ₸ / 46 990 ₸), rounded down to …90. */
export const PLANS: Plan[] = [
  { id: "1m", months: 1, priceKzt: 5990, days: 30 },
  { id: "3m", months: 3, priceKzt: 8490, days: 90 },
  { id: "12m", months: 12, priceKzt: 23490, days: 365, best: true },
];

export const MAX_DEVICES = 2;

export const formatKzt = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n)} ₸`;
export const perDay = (p: Plan) => Math.round(p.priceKzt / p.days);
/** What the same period costs when paid month by month: the honest "was" price next to a longer plan. */
export const monthlyRateTotal = (p: Plan) => PLANS[0].priceKzt * p.months;
