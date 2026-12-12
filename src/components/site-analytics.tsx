"use client";

import { Analytics } from "@vercel/analytics/next";

/**
 * Vercel Web Analytics: page views without cookies. Query strings and hashes are cut off because
 * sign-in and password-reset links carry one-time codes there. Turn it on in Vercel → Analytics.
 */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />;
}
