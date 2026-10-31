"use client";

import { useState } from "react";
import { Cloud, CloudOff, Eye, EyeOff, LoaderCircle, MailCheck, RefreshCw } from "lucide-react";
import { cloudConfigured } from "@/lib/cloud/client";
import { restoreFromCloud, signIn, signOut, signUp, syncNow, wipeCloud } from "@/lib/cloud/sync";
import { formatRelative } from "@/lib/dates";
import { useCloud } from "@/hooks/use-cloud";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";

export function CloudSection() {
  const c = useCloud();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | "restore" | "wipe">(null);

  if (!cloudConfigured) {
    return (
      <div className="space-y-3 text-sm text-muted">
        <p className="flex items-center gap-2 text-fg"><CloudOff className="size-4" />Cloud backup is not set up yet. Everything is stored on this device only.</p>
        <details className="rounded-xl border border-line p-4">
          <summary className="cursor-pointer font-medium text-fg">How to turn it on (about 5 minutes, free)</summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            <li>Create a free project at supabase.com.</li>
            <li>Open SQL Editor, paste the contents of <code className="rounded bg-surface-2 px-1">supabase/schema.sql</code> from this project, and run it.</li>
            <li>In Authentication → Providers → Email, switch off “Confirm email” (simplest for a personal app).</li>
            <li>In Project Settings → API copy the Project URL and the anon public key.</li>
            <li>Put them in <code className="rounded bg-surface-2 px-1">.env.local</code> as <code className="rounded bg-surface-2 px-1">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="rounded bg-surface-2 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>. On Vercel add the same two variables in Settings → Environment Variables, then redeploy.</li>
          </ol>
        </details>
      </div>
    );
  }

  const submit = async (kind: "in" | "up") => {
    setMsg(null);
    if (!email.includes("@") || password.length < 6) return setMsg({ tone: "error", text: "Enter a valid email and a password of at least 6 characters." });
    setBusy(true);
    const r = kind === "in" ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (r.error) {
      if (/not confirmed/i.test(r.error)) {
        setPending(true);
        setMsg({ tone: "info", text: "Your email is not confirmed yet. Open the link in the email, then press “I confirmed my email”." });
      } else setMsg({ tone: "error", text: r.error });
    } else if ("needsConfirm" in r && r.needsConfirm) {
      setPending(true);
      setMsg({ tone: "info", text: "Account created. Open the confirmation email, then press “I confirmed my email”." });
    } else setPassword("");
  };

  const checkConfirmed = async () => {
    setMsg(null);
    if (!email.includes("@") || password.length < 6) return setMsg({ tone: "error", text: "Enter your email and password, then check again." });
    setBusy(true);
    const r = await signIn(email.trim(), password);
    setBusy(false);
    if (!r.error) return setPassword("");
    setMsg(/not confirmed/i.test(r.error)
      ? { tone: "info", text: "Not confirmed yet. Open the link in the email (check Spam too), then press the button again." }
      : { tone: "error", text: r.error });
  };

  if (c.status === "starting") return <p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />Checking your session…</p>;

  if (c.status === "signed-out") {
    return (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit("in"); }}>
        <p className="max-w-[60ch] text-sm text-muted">Sign in to keep your vocabulary, progress, test results and voice recordings in the cloud and the same on every device. Your data is private to your account.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="c-email"><Input id="c-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="c-pw" hint="At least 6 characters."><div className="relative">
              <Input id="c-pw" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-11" />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-[10px] text-subtle hover:text-fg" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
                {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
          </Field>
        </div>
        {msg && <p role="alert" className={msg.tone === "error" ? "text-sm text-danger" : "text-sm text-accent-ink"}>{msg.text}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={busy}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Cloud className="size-4" />}Sign in</Button>
          <Button disabled={busy} onClick={() => void submit("up")}>Create account</Button>
        </div>
        {pending && (
          <Button variant="primary" disabled={busy} onClick={() => void checkConfirmed()}>
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <MailCheck className="size-4" />}I confirmed my email
          </Button>
        )}
        <p className="text-xs text-subtle">Signing in the first time merges what is on this device with what is in the cloud. Nothing is deleted.</p>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium"><Cloud className="size-4 text-accent" />Signed in as {c.email}</p>
          <p className="num mt-1 text-[13px] text-muted" aria-live="polite">
            {c.status === "syncing" ? "Syncing…" : c.status === "error" ? "Sync problem" : c.lastSyncedAt ? `Synced ${formatRelative(c.lastSyncedAt)}` : "Not synced yet"}
            {c.details && c.status === "idle" ? ` · ${c.details}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => void syncNow()} disabled={c.status === "syncing"}><RefreshCw className={c.status === "syncing" ? "size-4 animate-spin" : "size-4"} />Sync now</Button>
          <Button onClick={() => void signOut()}>Sign out</Button>
        </div>
      </div>
      {c.error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{c.error}</p>}
      <p className="max-w-[62ch] text-xs text-subtle">Changes are uploaded a few seconds after you make them and fetched when you return to the app. If two devices change the same thing at once, events (reviews, test results, sentences) are combined; for other edits the most recent one wins.</p>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Button size="sm" onClick={() => setConfirm("restore")}>Replace this device with the cloud copy</Button>
        <Button size="sm" variant="danger" onClick={() => setConfirm("wipe")}>Erase the cloud copy</Button>
      </div>
      <ConfirmDialog open={confirm === "restore"} onClose={() => setConfirm(null)} danger confirmLabel="Replace" title="Replace this device’s data?" description="Everything on this device is removed and replaced by what is in the cloud. Anything not yet uploaded is lost." onConfirm={() => void restoreFromCloud().then((e) => toast(e ?? "This device now matches the cloud", e ? "error" : "success"))} />
      <ConfirmDialog open={confirm === "wipe"} onClose={() => setConfirm(null)} danger confirmLabel="Erase cloud copy" title="Erase the cloud copy?" description="Your cloud data and recordings are deleted. This device keeps its data and will upload it again on the next sync." onConfirm={() => void wipeCloud().then((e) => toast(e ?? "Cloud copy erased", e ? "error" : "success"))} />
    </div>
  );
}
