"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { startCloud, updatePassword } from "@/lib/cloud/sync";
import { useCloud } from "@/hooks/use-cloud";
import { AuthFrame } from "@/components/access/auth-frame";
import { PasswordInput } from "@/components/access/password-input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";
import { useT } from "@/lib/i18n/client";

const MIN_PASSWORD = 8;

/** Opened from the "reset password" email: the link signs the person in, then they choose a new password. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const cloud = useCloud();
  const t = useT().auth;
  const r = t.reset;
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => startCloud(), []);

  if (cloud.status === "starting") {
    return <AuthFrame title={r.title}><p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />{r.checking}</p></AuthFrame>;
  }
  if (!cloud.email) {
    return (
      <AuthFrame title={r.expiredTitle} description={r.expiredText}>
        <a href="/signin" className="text-sm font-medium text-accent-ink underline">{r.expiredLink}</a>
      </AuthFrame>
    );
  }

  const submit = async () => {
    setError("");
    if (password.length < MIN_PASSWORD) return setError(t.signUp.shortPassword(MIN_PASSWORD));
    setBusy(true);
    const err = await updatePassword(password);
    setBusy(false);
    if (err) return setError(err);
    toast(r.saved);
    router.replace("/app");
  };

  return (
    <AuthFrame title={r.title} description={r.for(<strong className="text-fg">{cloud.email}</strong>)}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label={r.label} htmlFor="rp-pw" hint={t.passwordHint(MIN_PASSWORD)}>
          <PasswordInput id="rp-pw" autoComplete="new-password" minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy}>{busy && <LoaderCircle className="size-4 animate-spin" />}{r.save}</Button>
      </form>
    </AuthFrame>
  );
}
