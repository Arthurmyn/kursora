"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoaderCircle, MailCheck } from "lucide-react";
import { NAME_MAX, signUp, startCloud } from "@/lib/cloud/sync";
import { cloudConfigured } from "@/lib/cloud/client";
import { useCloud } from "@/hooks/use-cloud";
import { useT } from "@/lib/i18n/client";
import { AuthSplit, splitInput } from "@/components/access/auth-split";
import { ConsentChecks } from "@/components/access/consent-checks";
import { SocialButtons } from "@/components/access/social-buttons";
import { PasswordInput } from "@/components/access/password-input";
import { Field, Input } from "@/components/ui/fields";

const MIN_PASSWORD = 8;
const link = "font-medium text-accent-ink underline";

export default function SignUpPage() {
  const router = useRouter();
  const cloud = useCloud();
  const t = useT().auth;
  const s = t.signUp;
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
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
    return <AuthSplit title={s.title} lead={t.notConfigured}><a className={link} href="/app">{t.openApp}</a></AuthSplit>;
  }

  if (sentTo) {
    return (
      <AuthSplit title={s.checkTitle} lead={s.checkText(<strong className="text-fg">{sentTo}</strong>)}>
        <p className="flex items-center gap-2 text-sm text-muted">
          <MailCheck className="size-4 shrink-0 text-accent" />
          {s.checkThen(<a href="/signin" className={link}>{s.signInLink}</a>)}
        </p>
      </AuthSplit>
    );
  }

  const submit = async () => {
    setError("");
    if (!firstName.trim()) return setError(s.needName);
    if (!email.includes("@")) return setError(s.invalidEmail);
    if (password.length < MIN_PASSWORD) return setError(s.shortPassword(MIN_PASSWORD));
    if (!adult || !privacy) return setError(s.needConsent);
    setBusy(true);
    const r = await signUp(email.trim(), password, { first: firstName, last: lastName });
    setBusy(false);
    if (r.error) setError(/already registered/i.test(r.error) ? s.exists : r.error);
    else if (r.needsConfirm) setSentTo(email.trim());
  };

  return (
    <AuthSplit title={s.title} lead={<>{s.lead} <a href="/signin" className={link}>{s.leadLink}</a></>}>
      <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={s.firstName} htmlFor="su-first">
            <Input id="su-first" className={splitInput} autoComplete="given-name" maxLength={NAME_MAX} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </Field>
          <Field label={s.lastName} htmlFor="su-last">
            <Input id="su-last" className={splitInput} autoComplete="family-name" maxLength={NAME_MAX} value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </Field>
        </div>
        <Field label={t.email} htmlFor="su-email">
          <Input id="su-email" className={splitInput} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label={t.password} htmlFor="su-pw" hint={t.passwordHint(MIN_PASSWORD)}>
          <PasswordInput id="su-pw" className={splitInput} autoComplete="new-password" minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <div className="pt-1">
          <ConsentChecks adult={adult} privacy={privacy} onAdult={setAdult} onPrivacy={setPrivacy} />
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button
          type="submit"
          disabled={busy || !adult || !privacy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-[15px] font-semibold text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-45"
        >
          {busy && <LoaderCircle className="size-4 animate-spin" />}{s.submit}
        </button>
      </form>
      <SocialButtons />
      <p className="mt-3 text-center text-xs text-subtle">{t.afterSocial}</p>
      <p className="mt-6 text-xs text-subtle">{s.afterNote(<a href="/pricing" className="underline">{s.pricing}</a>)}</p>
    </AuthSplit>
  );
}
