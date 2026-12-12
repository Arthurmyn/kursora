"use client";

/** The two statements every account must accept: age and consent to processing personal data. */
export function ConsentChecks({ adult, privacy, onAdult, onPrivacy }: {
  adult: boolean;
  privacy: boolean;
  onAdult: (v: boolean) => void;
  onPrivacy: (v: boolean) => void;
}) {
  return (
    <div className="space-y-3 text-sm">
      <label className="flex items-start gap-2.5">
        <input type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" checked={adult} onChange={(e) => onAdult(e.target.checked)} />
        <span>I confirm that I am 18 years old or older.</span>
      </label>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" checked={privacy} onChange={(e) => onPrivacy(e.target.checked)} />
        <span>
          I agree to the processing of my personal data as described in the{" "}
          <a href="/privacy" target="_blank" className="font-medium text-accent-ink underline">Privacy Policy</a>.
        </span>
      </label>
    </div>
  );
}
