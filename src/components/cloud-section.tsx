"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Cloud, CloudOff, RefreshCw, Trash2 } from "lucide-react";
import { cloudConfigured } from "@/lib/cloud/client";
import { deleteAccount } from "@/lib/cloud/account";
import { restoreFromCloud, signOut, syncNow, wipeCloud } from "@/lib/cloud/sync";
import { formatRelative } from "@/lib/dates";
import { useCloud } from "@/hooks/use-cloud";
import { useAccess } from "@/components/access/access-gate";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** Deleting the account asks for the email typed out, so it cannot happen by a stray click. */
function DeleteAccount({ email }: { email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  const run = async () => {
    setBusy(true);
    setError("");
    const err = await deleteAccount();
    setBusy(false);
    if (err) return setError(err);
    toast("Your account was deleted");
    router.replace("/");
  };

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}><Trash2 className="size-4" />Delete account…</Button>
      <Dialog open={open} onClose={() => !busy && setOpen(false)} title="Delete your account?">
        <div className="space-y-4 text-sm">
          <p className="text-muted">
            This permanently deletes your login, your vocabulary, progress, test results, voice recordings and Telegram reminders,
            in the cloud and on this device. A paid access period that is still running ends and is not refunded automatically. This cannot be undone.
          </p>
          <Field label={`Type ${email} to confirm`} htmlFor="del-email">
            <Input id="del-email" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </Field>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="red" disabled={!matches || busy} onClick={() => void run()}>{busy ? "Deleting…" : "Delete account"}</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

export function CloudSection() {
  const c = useCloud();
  const access = useAccess();
  const [confirm, setConfirm] = useState<null | "restore" | "wipe">(null);

  if (!cloudConfigured) {
    return <p className="flex items-center gap-2 text-sm text-muted"><CloudOff className="size-4" />Accounts are not set up in this build. Everything is stored on this device only.</p>;
  }
  if (!c.email) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium"><Cloud className="size-4 text-accent" />Signed in as {c.email}</p>
          {access.status === "ok" && (
            <p className="mt-1 text-[13px] text-muted">{access.isAdmin && !access.accessUntil ? "Admin account" : access.accessUntil ? `Access until ${formatDate(access.accessUntil)}` : ""}</p>
          )}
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
      <div className="border-t border-line pt-4">
        <p className="mb-3 max-w-[62ch] text-sm text-muted">Deleting your account removes all your data from Kursora for good.</p>
        <DeleteAccount email={c.email} />
      </div>
      <ConfirmDialog open={confirm === "restore"} onClose={() => setConfirm(null)} danger confirmLabel="Replace" title="Replace this device’s data?" description="Everything on this device is removed and replaced by what is in the cloud. Anything not yet uploaded is lost." onConfirm={() => void restoreFromCloud().then((e) => toast(e ?? "This device now matches the cloud", e ? "error" : "success"))} />
      <ConfirmDialog open={confirm === "wipe"} onClose={() => setConfirm(null)} danger confirmLabel="Erase cloud copy" title="Erase the cloud copy?" description="Your cloud data and recordings are deleted. This device keeps its data and will upload it again on the next sync." onConfirm={() => void wipeCloud().then((e) => toast(e ?? "Cloud copy erased", e ? "error" : "success"))} />
    </div>
  );
}
