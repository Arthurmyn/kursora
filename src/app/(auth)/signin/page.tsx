"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { startCloud, signIn, requestPasswordReset } from "@/lib/cloud/sync";
import { cloudConfigured } from "@/lib/cloud/client";
import { useCloud } from "@/hooks/use-cloud";
import { useT } from "@/lib/i18n/client";
import { AuthSplit, splitInput } from "@/components/access/auth-split";
import { GoogleButton } from "@/components/access/google-button";
import { PasswordInput, safeNext } from "@/components/access/password-input";
import { Field, Input } from "@/components/ui/fields";

const link = "font-medium text-accent-ink underline";

function SignInForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const cloud = useCloud();
  const t = useT().auth;
  const s = t.signIn;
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
    return <AuthSplit title={s.title} lead={t.notConfigured}><a className={link} href="/app">{t.openApp}</a></AuthSplit>;
  }

  const submit = async () => {
    setMsg(null);
    if (!email.includes("@") || !password) return setMsg({ tone: "error", text: s.needBoth });
    setBusy(true);
    const r = await signIn(email.trim(), password);
    setBusy(false);
    if (r.error) {
      setMsg(/not confirmed/i.test(r.error)
        ? { tone: "info", text: s.notConfirmed }
        : /invalid login/i.test(r.error) ? { tone: "error", text: s.wrong } : { tone: "error", text: r.error });
    }
  };

  const forgot = async () => {
    setMsg(null);
    if (!email.includes("@")) return setMsg({ tone: "error", text: s.forgotNeedEmail });
    setBusy(true);
    const err = await requestPasswordReset(email.trim());
    setBusy(false);
    setMsg(err ? { tone: "error", text: err } : { tone: "info", text: s.resetSent });
  };

  return (
    <AuthSplit title={s.title} lead={<>{s.lead} <a href="/signup" className={link}>{s.leadLink}</a></>}>
      <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label={t.email} htmlFor="si-email">
          <Input id="si-email" className={splitInput} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label={t.password} htmlFor="si-pw">
          <PasswordInput id="si-pw" className={splitInput} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <div className="flex justify-end">
          <button type="button" className="text-sm text-muted underline hover:text-fg" onClick={() => void forgot()} disabled={busy}>{s.forgot}</button>
        </div>
        {msg && <p role="alert" className={msg.tone === "error" ? "text-sm text-danger" : "text-sm text-accent-ink"}>{msg.text}</p>}
        <button
          type="submit"
          disabled={busy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-[15px] font-semibold text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-45"
        >
          {busy && <LoaderCircle className="size-4 animate-spin" />}{s.submit}
        </button>
      </form>
      <GoogleButton onError={(text) => setMsg({ tone: "error", text })} />
    </AuthSplit>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
