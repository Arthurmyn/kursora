"use client";

import { useT } from "@/lib/i18n/client";

/** The two statements every account must accept: age and consent to processing personal data. */
export function ConsentChecks({ adult, privacy, onAdult, onPrivacy }: {
  adult: boolean;
  privacy: boolean;
  onAdult: (v: boolean) => void;
  onPrivacy: (v: boolean) => void;
}) {
  const t = useT().consent;
  return (
    <div className="space-y-3 text-sm">
      <label className="flex items-start gap-2.5">
        <input type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" checked={adult} onChange={(e) => onAdult(e.target.checked)} />
        <span>{t.adult}</span>
      </label>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" checked={privacy} onChange={(e) => onPrivacy(e.target.checked)} />
        <span>{t.privacy(<a href="/privacy" target="_blank" className="font-medium text-accent-ink underline">{t.privacyLink}</a>)}</span>
      </label>
    </div>
  );
}
