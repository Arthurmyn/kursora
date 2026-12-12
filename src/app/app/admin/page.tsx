"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, LoaderCircle, Plus, RefreshCw } from "lucide-react";
import { admin, type AdminAccount } from "@/lib/cloud/account";
import { useAccess } from "@/components/access/access-gate";
import { PasswordInput } from "@/components/access/password-input";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { Card, PageHeader, Segmented } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const daysLeft = (iso: string) => Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000);

/** 12 characters without look-alikes (0/O, 1/l), easy to read out to a student. */
function generatePassword() {
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

function Status({ a }: { a: AdminAccount }) {
  if (a.is_admin) return <span className="text-accent-ink">Admin</span>;
  if (!a.access_until) return <span className="text-subtle">No access yet</span>;
  const d = daysLeft(a.access_until);
  if (d <= 0) return <span className="text-danger">Ended {formatDate(a.access_until)}</span>;
  return <span className={d <= 5 ? "text-warn" : "text-success"}>Until {formatDate(a.access_until)} · {d} d</span>;
}

function CreateAccount({ onCreated }: { onCreated: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(generatePassword);
  const [months, setMonths] = useState<"0" | "1" | "3" | "12">("1");
  const [devices, setDevices] = useState<"1" | "2">("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ email: string; password: string } | null>(null);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await admin.create({ email: email.trim(), password, months: Number(months), maxDevices: Number(devices) as 1 | 2 });
      setDone({ email: email.trim(), password });
      setEmail("");
      setPassword(generatePassword());
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold">Create an account for a student</h2>
      <p className="mt-1 text-sm text-muted">The email is confirmed at once. The student accepts the privacy policy and confirms their age at first sign-in.</p>
      <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="ad-email"><Input id="ad-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          <Field label="Password" htmlFor="ad-pw" hint={<button type="button" className="underline" onClick={() => setPassword(generatePassword())}>Generate another</button>}>
            <PasswordInput id="ad-pw" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <div className="space-y-2"><p className="text-[13px] font-medium text-muted">Access</p>
            <Segmented label="Access period" value={months} onChange={setMonths} options={[{ value: "0", label: "None yet" }, { value: "1", label: "1 month" }, { value: "3", label: "3 months" }, { value: "12", label: "12 months" }]} />
          </div>
          <div className="space-y-2"><p className="text-[13px] font-medium text-muted">Devices</p>
            <Segmented label="Device limit" value={devices} onChange={setDevices} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }]} />
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}Create account</Button>
      </form>
      {done && (
        <div className="mt-5 rounded-xl bg-success-soft px-4 py-3 text-sm">
          <p className="font-medium text-success">Account created. Send the student:</p>
          <p className="num mt-1 select-all">{done.email} / {done.password}</p>
          <p className="mt-1 text-muted">Sign in at {typeof window !== "undefined" ? window.location.origin : ""}/signin. The password is not shown again.</p>
        </div>
      )}
    </Card>
  );
}

function AccountRow({ a, onChange }: { a: AdminAccount; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const act = (label: string, fn: () => Promise<unknown>) => async () => {
    setBusy(true);
    try {
      await fn();
      toast(label);
      onChange();
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const editNote = () => {
    const note = window.prompt(`Note for ${a.email} (for example the payment date and amount)`, a.note);
    if (note !== null) void act("Note saved", () => admin.setNote(a.user_id, note))();
  };

  return (
    <li className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{a.email}</p>
          <p className="mt-0.5 text-[13px]"><Status a={a} /></p>
          <p className="num mt-0.5 text-[13px] text-muted">
            Devices {a.devices}/{a.max_devices}{a.last_seen ? ` · last seen ${formatDate(a.last_seen)}` : ""} · joined {formatDate(a.created_at)}{a.consented ? "" : " · policy not accepted yet"}
          </p>
          {a.note && <p className="mt-1 text-[13px] text-subtle">{a.note}</p>}
        </div>
        {busy && <LoaderCircle className="size-4 animate-spin text-muted" />}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[1, 3, 12].map((m) => (
          <Button key={m} size="sm" disabled={busy} onClick={act(`Added ${m} month${m > 1 ? "s" : ""}`, () => admin.extend(a.user_id, m))}>+{m} mo</Button>
        ))}
        <Button size="sm" variant="danger" disabled={busy || !a.access_until} onClick={act("Access ended", () => admin.setUntil(a.user_id, null))}>End access</Button>
        <Button size="sm" disabled={busy} onClick={act(`Device limit ${a.max_devices === 2 ? 1 : 2}`, () => admin.setMaxDevices(a.user_id, a.max_devices === 2 ? 1 : 2))}>Limit: {a.max_devices === 2 ? "make 1" : "make 2"}</Button>
        <Button size="sm" disabled={busy || a.devices === 0} onClick={act("Devices freed", () => admin.resetDevices(a.user_id))}>Free devices</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={editNote}>Note</Button>
      </div>
    </li>
  );
}

export default function AdminPage() {
  const access = useAccess();
  const isAdmin = access.status === "ok" && access.isAdmin;
  const [rows, setRows] = useState<AdminAccount[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(() => {
    admin.list().then((r) => { setRows(r); setError(""); }, (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((r) => !q || r.email.toLowerCase().includes(q) || r.note.toLowerCase().includes(q));
  }, [rows, query]);

  if (!isAdmin) {
    return (
      <>
        <PageHeader title="Admin" />
        <p className="text-sm text-muted">This page is for administrators.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Accounts" description="Turn on access after a payment, free devices, and create ready-made accounts." actions={<Button onClick={load}><RefreshCw className="size-4" />Refresh</Button>} />
      <div className="space-y-6">
        <CreateAccount onCreated={load} />
        <section aria-labelledby="acc-h" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="acc-h" className="flex items-center gap-2 text-lg font-semibold"><KeyRound className="size-4 text-accent" />All accounts {rows && <span className="num text-sm font-normal text-muted">{rows.length}</span>}</h2>
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search email or note" aria-label="Search accounts" className="max-w-xs" />
          </div>
          {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
          {!rows && !error && <p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />Loading…</p>}
          {rows && shown.length === 0 && <p className="text-sm text-muted">{query ? "No account matches." : "No accounts yet."}</p>}
          <ul className="space-y-2">{shown.map((a) => <AccountRow key={a.user_id} a={a} onChange={load} />)}</ul>
        </section>
      </div>
    </>
  );
}
