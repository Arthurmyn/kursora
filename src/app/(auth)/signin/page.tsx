"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { startCloud, signIn, requestPasswordReset } from "@/lib/cloud/sync";
import { cloudConfigured } from "@/lib/cloud/client";
import { useCloud } from "@/hooks/use-cloud";
import { AuthFrame } from "@/components/access/auth-frame";
import { PasswordInput, safeNext } from "@/components/access/password-input";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";

function SignInForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const cloud = useCloud();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  useEffect(() => startCloud(), []);
  // Already signed in (or just signed in): go on to the platform.
  useEffect(() => {
    if (cloud.email) router.replace(next);
  }, [cloud.email, next, router]);

  if (!cloudConfigured) {
    return <AuthFrame title="Sign in" description="Accounts are not configured in this build. Open the platform directly."><a className="text-sm font-medium text-accent-ink underline" href="/app">Open Kursora</a></AuthFrame>;
  }

  const submit = async () => {
    setMsg(null);
    if (!email.includes("@") || !password) return setMsg({ tone: "error", text: "Enter your email and password." });
    setBusy(true);
    const r = await signIn(email.trim(), password);
    setBusy(false);
    if (r.error) {
      setMsg(/not confirmed/i.test(r.error)
        ? { tone: "info", text: "Your email is not confirmed yet. Open the link in the email we sent (check Spam too), then sign in." }
        : /invalid login/i.test(r.error) ? { tone: "error", text: "Wrong email or password." } : { tone: "error", text: r.error });
    }
  };

  const forgot = async () => {
    setMsg(null);
    if (!email.includes("@")) return setMsg({ tone: "error", text: "Enter your email first, then press “Forgot password”." });
    setBusy(true);
    const err = await requestPasswordReset(email.trim());
    setBusy(false);
    setMsg(err ? { tone: "error", text: err } : { tone: "info", text: "If an account exists for this email, a link to set a new password is on its way." });
  };

  return (
    <AuthFrame title="Sign in" description={<>New to Kursora? <a href="/signup" className="font-medium text-accent-ink underline">Create an account</a></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Email" htmlFor="si-email"><Input id="si-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
        <Field label="Password" htmlFor="si-pw"><PasswordInput id="si-pw" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
        {msg && <p role="alert" className={msg.tone === "error" ? "text-sm text-danger" : "text-sm text-accent-ink"}>{msg.text}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="submit" variant="primary" disabled={busy}>{busy && <LoaderCircle className="size-4 animate-spin" />}Sign in</Button>
          <button type="button" className="text-sm text-muted underline hover:text-fg" onClick={() => void forgot()} disabled={busy}>Forgot password?</button>
        </div>
      </form>
    </AuthFrame>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
