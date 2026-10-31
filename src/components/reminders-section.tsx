"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, Plus, Send, X } from "lucide-react";
import { getClient } from "@/lib/cloud/client";
import { useCloud } from "@/hooks/use-cloud";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";

const BOT = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
const DEFAULT_TIMES = ["09:00", "12:30", "16:00", "19:30", "22:00"];

interface Row { enabled: boolean; chat_id: number | null; link_code: string | null; times: string[]; tz: string }

const newCode = () => crypto.randomUUID().replace(/-/g, "");
const validTz = (z: string) => { try { new Intl.DateTimeFormat("en", { timeZone: z.trim() }); return true; } catch { return false; } };
const deviceTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Moscow";

export function RemindersSection() {
  const cloud = useCloud();
  const signedIn = cloud.status !== "unconfigured" && cloud.status !== "starting" && cloud.status !== "signed-out" && !!cloud.email;
  const [row, setRowState] = useState<Row | null>(null);
  // The latest row, so quick consecutive edits never build on a stale copy.
  const rowRef = useRef<Row | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const setRow = useCallback((r: Row | null) => { rowRef.current = r; setRowState(r); }, []);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Edits to the times and the zone stay here until "Save times" is pressed.
  const [draft, setDraft] = useState<{ times: string[]; tz: string } | null>(null);

  const apply = useCallback((r: { data: unknown; error: { message: string } | null }) => {
    if (r.error) setError(/relation|schema cache|42P01|PGRST205/i.test(r.error.message) ? "The reminders table is missing. Run supabase/schema.sql again in the Supabase SQL editor." : r.error.message);
    else setError("");
    setRow(r.data as Row | null);
    setLoaded(true);
  }, [setRow]);
  const fetchRow = () => getClient()?.from("reminders").select("enabled,chat_id,link_code,times,tz").maybeSingle();

  useEffect(() => {
    if (signedIn) void fetchRow()?.then(apply);
  }, [signedIn, apply]);

  /** Applies the change on screen at once, then writes it; writes run one after another. */
  const save = (patch: Partial<Row>): Promise<boolean> => {
    const db = getClient();
    if (!db) return Promise.resolve(false);
    const next = { enabled: true, chat_id: null, link_code: newCode(), times: DEFAULT_TIMES, tz: deviceTz(), ...rowRef.current, ...patch };
    setRow(next);
    setBusy(true);
    const run = queue.current.then(async () => {
      const userId = (await db.auth.getSession()).data.session?.user.id;
      const { error: e } = await db.from("reminders").upsert({ user_id: userId, ...next }, { onConflict: "user_id" });
      if (e) setError(e.message);
      else setError("");
      return !e;
    });
    queue.current = run.then(() => setBusy(false), () => setBusy(false));
    return run;
  };

  if (!BOT) {
    return (
      <p className="max-w-[62ch] text-sm text-muted">
        Telegram is not set up yet. Create a bot with @BotFather, add its username as <code className="rounded bg-surface-2 px-1">NEXT_PUBLIC_TELEGRAM_BOT_USERNAME</code> and follow the “Telegram reminders” steps in the README.
      </p>
    );
  }
  if (!signedIn) {
    return <p className="text-sm text-muted">Sign in under <strong className="text-fg">Cloud backup</strong> first: reminders use your synced progress to count the words that are due.</p>;
  }
  if (!loaded) return <p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />Loading…</p>;

  const connected = row?.chat_id != null;
  const times = draft?.times ?? row?.times ?? DEFAULT_TIMES;
  const tz = draft?.tz ?? row?.tz ?? deviceTz();
  const edit = (patch: Partial<{ times: string[]; tz: string }>) => setDraft({ times, tz, ...patch });
  const validTimes = [...new Set(times.filter((t) => /^\d{2}:\d{2}$/.test(t)))].sort();
  const canSave = !!draft && validTimes.length > 0 && validTz(tz) && !busy;
  const saveDraft = () => {
    void save({ times: validTimes, tz: tz.trim() }).then((ok) => {
      if (ok) {
        setDraft(null);
        toast("Reminder times saved");
      }
    });
  };

  return (
    <div className="space-y-5">
      {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}

      {!connected ? (
        <div className="space-y-3">
          <p className="max-w-[62ch] text-sm text-muted">Press the button, then <strong className="text-fg">Start</strong> in Telegram. The bot links your chat to this account.</p>
          <div className="flex flex-wrap gap-2">
            {row?.link_code ? (
              <>
                <a href={`https://t.me/${BOT}?start=${row.link_code}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent-hover"><Send className="size-4" />Open Telegram</a>
                <Button onClick={() => void fetchRow()?.then(apply)}>I pressed Start</Button>
              </>
            ) : (
              <Button variant="primary" disabled={busy} onClick={() => void save({ link_code: newCode() })}><Send className="size-4" />Connect Telegram</Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-success">Connected to Telegram</p>
          <div className="flex gap-2">
            <Button size="sm" disabled={busy} onClick={() => void save({ enabled: !row!.enabled }).then((ok) => ok && toast(row!.enabled ? "Reminders paused" : "Reminders on"))}>{row!.enabled ? "Pause reminders" : "Resume reminders"}</Button>
            <Button size="sm" variant="danger" disabled={busy} onClick={() => void save({ chat_id: null, link_code: newCode() })}>Disconnect</Button>
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-[13px] font-medium text-muted">Reminder times</p>
        <div className="flex flex-wrap items-center gap-2">
          {times.map((t, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <Input type="time" value={t} onChange={(e) => edit({ times: times.map((x, n) => (n === i ? e.target.value : x)) })} className="num w-28" aria-label={`Reminder ${i + 1}`} />
              {times.length > 1 && <button onClick={() => edit({ times: times.filter((_, n) => n !== i) })} className="rounded p-1 text-subtle hover:text-fg" aria-label={`Remove reminder ${t}`}><X className="size-4" /></button>}
            </span>
          ))}
          {times.length < 8 && <Button size="sm" onClick={() => edit({ times: [...times, "20:00"] })}><Plus className="size-4" />Add time</Button>}
        </div>
        <p className="mt-2 text-[13px] text-subtle">The default gaps of 3–4 hours match the spiral: a new word returns after 3 h, then 4 h later, then the next day.</p>
      </div>

      <Field label="Time zone" htmlFor="r-tz" hint={<>Reminders follow this zone. <Link href="https://en.wikipedia.org/wiki/List_of_tz_database_time_zones" className="underline" target="_blank">Zone names</Link>, for example Europe/Moscow.</>}>
        <Input id="r-tz" value={tz} onChange={(e) => edit({ tz: e.target.value })} aria-invalid={!validTz(tz)} className="max-w-xs" />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={!canSave} onClick={saveDraft}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}Save times</Button>
        {draft && <Button onClick={() => setDraft(null)} disabled={busy}>Cancel</Button>}
        <span className="text-[13px] text-subtle" aria-live="polite">{draft ? "You have unsaved changes." : "Saved."}</span>
      </div>
    </div>
  );
}
