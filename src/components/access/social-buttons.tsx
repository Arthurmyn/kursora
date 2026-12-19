"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { signInWithProvider, type OAuthProvider } from "@/lib/cloud/sync";
import { useT } from "@/lib/i18n/client";

const LOGOS: Record<OAuthProvider, React.ReactNode> = {
  google: (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z" />
    </svg>
  ),
  apple: (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden="true">
      <path d="M17.05 12.54c-.03-2.7 2.2-4 2.3-4.06a4.94 4.94 0 0 0-3.9-2.11c-1.64-.17-3.22.98-4.06.98-.85 0-2.13-.96-3.51-.93a5.18 5.18 0 0 0-4.37 2.66c-1.88 3.26-.48 8.07 1.33 10.71.9 1.29 1.95 2.74 3.33 2.69 1.34-.05 1.85-.86 3.47-.86 1.61 0 2.07.86 3.49.83 1.44-.02 2.35-1.3 3.22-2.61a10.6 10.6 0 0 0 1.47-2.99 4.64 4.64 0 0 1-2.77-4.31zM14.4 4.6A4.71 4.71 0 0 0 15.48 1.2a4.8 4.8 0 0 0-3.11 1.6 4.48 4.48 0 0 0-1.11 3.28 3.96 3.96 0 0 0 3.14-1.49z" />
    </svg>
  ),
};

const NAMES: Record<OAuthProvider, string> = { google: "Google", apple: "Apple" };

/** "Or continue with" Google (Gmail) and Apple. Each provider has to be switched on in Supabase. */
export function SocialButtons() {
  const t = useT().auth;
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  const [message, setMessage] = useState("");

  const go = async (provider: OAuthProvider) => {
    setMessage("");
    setBusy(provider);
    const r = await signInWithProvider(provider);
    // On success the browser is already leaving for the provider: keep the spinner.
    if (r.disabled || r.error) {
      setBusy(null);
      setMessage(r.disabled ? t.unavailable(NAMES[provider]) : r.error!);
    }
  };

  return (
    <>
      <div className="my-6 flex items-center gap-3 text-[13px] text-subtle">
        <span className="h-px flex-1 bg-line" />{t.or}<span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(["google", "apple"] as const).map((provider) => (
          <button
            key={provider}
            type="button"
            disabled={busy !== null}
            onClick={() => void go(provider)}
            className="flex h-12 items-center justify-center gap-2.5 rounded-xl border border-line-strong bg-surface text-[15px] font-medium transition-colors hover:bg-surface-2 disabled:opacity-50"
          >
            {busy === provider ? <LoaderCircle className="size-[18px] animate-spin" /> : LOGOS[provider]}
            {NAMES[provider]}
          </button>
        ))}
      </div>
      {message && <p role="alert" className="mt-3 text-center text-sm text-danger">{message}</p>}
    </>
  );
}
