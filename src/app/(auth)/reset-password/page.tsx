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

const MIN_PASSWORD = 8;

/** Opened from the "reset password" email: the link signs the person in, then they choose a new password. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const cloud = useCloud();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => startCloud(), []);

  if (cloud.status === "starting") {
    return <AuthFrame title="Set a new password"><p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />Checking the link…</p></AuthFrame>;
  }
  if (!cloud.email) {
    return (
      <AuthFrame title="This link has expired" description="Reset links work once and for a limited time.">
        <a href="/signin" className="text-sm font-medium text-accent-ink underline">Request a new link on the sign-in page</a>
      </AuthFrame>
    );
  }

  const submit = async () => {
    setError("");
    if (password.length < MIN_PASSWORD) return setError(`Use a password of at least ${MIN_PASSWORD} characters.`);
    setBusy(true);
    const err = await updatePassword(password);
    setBusy(false);
    if (err) return setError(err);
    toast("Password changed");
    router.replace("/app");
  };

  return (
    <AuthFrame title="Set a new password" description={<>For <strong className="text-fg">{cloud.email}</strong></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="New password" htmlFor="rp-pw" hint={`At least ${MIN_PASSWORD} characters.`}>
          <PasswordInput id="rp-pw" autoComplete="new-password" minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy}>{busy && <LoaderCircle className="size-4 animate-spin" />}Save password</Button>
      </form>
    </AuthFrame>
  );
}
