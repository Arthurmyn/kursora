"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { acceptConsents, getAccess, getAccessServer, recheckAccess, startAccess, subscribeAccess } from "@/lib/cloud/access";
import { signOut } from "@/lib/cloud/sync";
import { useCloud } from "@/hooks/use-cloud";
import { SITE } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { AuthFrame } from "./auth-frame";
import { ConsentChecks } from "./consent-checks";
import { PaymentSteps, PlanCards } from "./payment";

export function useAccess() {
  return useSyncExternalStore(subscribeAccess, getAccess, getAccessServer);
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function Spinner() {
  return (
    <main className="grid min-h-dvh place-items-center bg-shell" aria-busy="true">
      <p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />Checking your access…</p>
    </main>
  );
}

function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Button disabled={busy} onClick={() => { setBusy(true); void signOut().finally(() => setBusy(false)); }}>
      Sign out
    </Button>
  );
}

function CheckAgain({ label = "Check again" }: { label?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button variant="primary" disabled={busy} onClick={() => { setBusy(true); void recheckAccess().finally(() => setBusy(false)); }}>
      {busy ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}{label}
    </Button>
  );
}

function ConsentScreen() {
  const [adult, setAdult] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <AuthFrame title="Before you start" description="Please confirm the following to use Kursora. We updated our Privacy Policy, or your account was created for you.">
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
          <Button type="submit" variant="primary" disabled={!adult || !privacy || busy}>Continue</Button>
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
          title={access.accessUntil ? "Your access has ended" : "Your account is ready"}
          description={access.accessUntil
            ? <>Access for <strong className="text-fg">{cloud.email}</strong> ended on {formatDate(access.accessUntil)}. Your words and results are kept: renew to continue where you stopped.</>
            : <>Signed in as <strong className="text-fg">{cloud.email}</strong>. Choose a plan to open the platform.</>}
        >
          <PlanCards compact />
          <h2 className="mt-6 text-[15px] font-semibold">How to pay</h2>
          <div className="mt-2"><PaymentSteps email={cloud.email} /></div>
          <div className="mt-6 flex flex-wrap gap-2">
            <CheckAgain label="I have paid, check again" />
            <SignOutButton />
          </div>
        </AuthFrame>
      );
    case "device_limit":
      return (
        <AuthFrame
          title="Device limit reached"
          description={<>This account is already used on {access.used} of {access.maxDevices} allowed devices. To use it here, ask us to free a device{SITE.telegram ? <> (<a className="font-medium text-accent-ink underline" href={`https://t.me/${SITE.telegram}`} target="_blank" rel="noreferrer">@{SITE.telegram}</a>)</> : null}.</>}
        >
          <div className="flex flex-wrap gap-2">
            <CheckAgain />
            <SignOutButton />
          </div>
        </AuthFrame>
      );
    case "error":
      return (
        <AuthFrame title="Something went wrong" description={access.message}>
          <div className="flex flex-wrap gap-2">
            <CheckAgain label="Try again" />
            <SignOutButton />
          </div>
        </AuthFrame>
      );
  }
}
