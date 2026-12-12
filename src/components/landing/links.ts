import type { LandingLink } from "./landing-frame";

// Links into the platform are plain anchors: /app has its own layout, so a full load is expected.
// Signed-out visitors who follow them land on the sign-in page and come back after signing in.
export const LANDING_NAV: LandingLink[] = [
  { href: "/pricing", label: "Pricing" },
  { href: "/app/learn", label: "Vocabulary" },
  { href: "/app/listening", label: "Listening" },
  { href: "/app/speaking", label: "Speaking" },
];
export const LANDING_CTA: LandingLink = { href: "/signin", label: "Sign in" };
