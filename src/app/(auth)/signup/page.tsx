"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoaderCircle, MailCheck } from "lucide-react";
import { signUp, startCloud } from "@/lib/cloud/sync";
import { cloudConfigured } from "@/lib/cloud/client";
import { useCloud } from "@/hooks/use-cloud";
import { AuthFrame } from "@/components/access/auth-frame";
import { ConsentChecks } from "@/components/access/consent-checks";
import { PasswordInput } from "@/components/access/password-input";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";

const MIN_PASSWORD = 8;

export default function SignUpPage() {
  const router = useRouter();
  const cloud = useCloud();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adult, setAdult] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => startCloud(), []);
  useEffect(() => {
    if (cloud.email) router.replace("/app");
  }, [cloud.email, router]);

  if (!cloudConfigured) {
    return <AuthFrame title="Create an account" description="Accounts are not configured in this build."><a className="text-sm font-medium text-accent-ink underline" href="/app">Open Kursora</a></AuthFrame>;
  }

  if (sentTo) {
    return (
      <AuthFrame title="Check your email" description={<>We sent a confirmation link to <strong className="text-fg">{sentTo}</strong>. Open it to finish creating your account (check Spam too).</>}>
        <p className="flex items-center gap-2 text-sm text-muted"><MailCheck className="size-4 text-accent" />After confirming, <a href="/signin" className="font-medium text-accent-ink underline">sign in</a>.</p>
      </AuthFrame>
    );
  }

  const submit = async () => {
    setError("");
    if (!email.includes("@")) return setError("Enter a valid email.");
    if (password.length < MIN_PASSWORD) return setError(`Use a password of at least ${MIN_PASSWORD} characters.`);
    if (!adult || !privacy) return setError("Please confirm both statements to continue.");
    setBusy(true);
    const r = await signUp(email.trim(), password);
    setBusy(false);
    if (r.error) setError(/already registered/i.test(r.error) ? "An account with this email already exists. Sign in instead." : r.error);
    else if (r.needsConfirm) setSentTo(email.trim());
  };

  return (
    <AuthFrame title="Create an account" description={<>Already have one? <a href="/signin" className="font-medium text-accent-ink underline">Sign in</a></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Email" htmlFor="su-email"><Input id="su-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
        <Field label="Password" htmlFor="su-pw" hint={`At least ${MIN_PASSWORD} characters.`}>
          <PasswordInput id="su-pw" autoComplete="new-password" minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <ConsentChecks adult={adult} privacy={privacy} onAdult={setAdult} onPrivacy={setPrivacy} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy || !adult || !privacy}>{busy && <LoaderCircle className="size-4 animate-spin" />}Create account</Button>
        <p className="text-xs text-subtle">After you sign up, the platform opens once a plan is paid. See <a href="/pricing" className="underline">pricing</a>.</p>
      </form>
    </AuthFrame>
  );
}
