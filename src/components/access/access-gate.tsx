"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { acceptConsents, getAccess, getAccessServer, recheckAccess, startAccess, subscribeAccess } from "@/lib/cloud/access";
import { signOut } from "@/lib/cloud/sync";
import { useCloud } from "@/hooks/use-cloud";
import { SITE } from "@/lib/site";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { AuthFrame } from "./auth-frame";
import { ConsentChecks } from "./consent-checks";
import { PaymentSteps, PlanCards } from "./payment";

export function useAccess() {
  return useSyncExternalStore(subscribeAccess, getAccess, getAccessServer);
}


function Spinner() {
  const t = useT().gate;
  return (
    <main className="grid min-h-dvh place-items-center bg-shell" aria-busy="true">
      <p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />{t.checking}</p>
    </main>
  );
}

function SignOutButton() {
  const t = useT().gate;
  const [busy, setBusy] = useState(false);
  return (
    <Button disabled={busy} onClick={() => { setBusy(true); void signOut().finally(() => setBusy(false)); }}>
      {t.signOut}
    </Button>
  );
}

function CheckAgain({ label }: { label?: string }) {
  const t = useT().gate;
  const [busy, setBusy] = useState(false);
  return (
    <Button variant="primary" disabled={busy} onClick={() => { setBusy(true); void recheckAccess().finally(() => setBusy(false)); }}>
      {busy ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}{label ?? t.checkAgain}
    </Button>
  );
}

function ConsentScreen() {
  const t = useT().gate;
  const [adult, setAdult] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <AuthFrame title={t.consentTitle} description={t.consentText}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          void acceptConsents().then((err) => { setBusy(false); if (err) setError(err); });
        }}
      >
        <ConsentChecks adult={adult} privacy={privacy} onAdult={setAdult} onPrivacy={setPrivacy} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={!adult || !privacy || busy}>{t.continue}</Button>
          <SignOutButton />
        </div>
      </form>
    </AuthFrame>
  );
}

/**
 * Lets the platform render only for a signed-in account that accepted the privacy policy, has access
 * that has not ended and is within its device limit. The server enforces the same rules for data
 * (row level security); this screen is what the person sees.
 */
export function AccessGate({ children }: { children: ReactNode }) {
  const access = useAccess();
  const cloud = useCloud();
  const router = useRouter();
  const path = usePathname();
  const t = useT().gate;
  const locale = useLocale();
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString(LOCALE_TAG[locale], { day: "numeric", month: "long", year: "numeric" });
  const email = <strong className="text-fg">{cloud.email}</strong>;

  useEffect(() => {
    startAccess();
  }, []);

  useEffect(() => {
    if (access.status === "signed-out") router.replace(`/signin?next=${encodeURIComponent(path)}`);
  }, [access.status, path, router]);

  switch (access.status) {
    case "ok":
    case "local":
      return <>{children}</>;
    case "checking":
    case "signed-out":
      return <Spinner />;
    case "consent":
      return <ConsentScreen />;
    case "no_access":
      return (
        <AuthFrame
          wide
          title={access.accessUntil ? t.endedTitle : t.planTitle}
          description={access.accessUntil ? t.endedText(email, formatDate(access.accessUntil)) : t.planText(email)}
        >
          <PlanCards compact />
          <h2 className="mt-6 text-[15px] font-semibold">{t.howToPay}</h2>
          <div className="mt-2"><PaymentSteps email={cloud.email} /></div>
          <div className="mt-6 flex flex-wrap gap-2">
            <CheckAgain label={t.paid} />
            <SignOutButton />
          </div>
        </AuthFrame>
      );
    case "device_limit":
      return (
        <AuthFrame
          title={t.deviceTitle}
          description={t.deviceText(access.used, access.maxDevices, SITE.telegram ? <> (<a className="font-medium text-accent-ink underline" href={`https://t.me/${SITE.telegram}`} target="_blank" rel="noreferrer">@{SITE.telegram}</a>)</> : null)}
        >
          <div className="flex flex-wrap gap-2">
            <CheckAgain />
            <SignOutButton />
          </div>
        </AuthFrame>
      );
    case "error":
      return (
        <AuthFrame title={t.errorTitle} description={access.message}>
          <div className="flex flex-wrap gap-2">
            <CheckAgain label={t.tryAgain} />
            <SignOutButton />
          </div>
        </AuthFrame>
      );
  }
}
