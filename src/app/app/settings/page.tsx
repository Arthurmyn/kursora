"use client";

import { useRef, useState } from "react";
import { Database, Download, Moon, Plus, Sun, Monitor, Trash2, Upload, X } from "lucide-react";
import { downloadText, itemsToCsv } from "@/lib/csv";
import { SRS } from "@/lib/constants";
import { dayKey } from "@/lib/dates";
import {
  sanitizeActivity, sanitizeAttempts, sanitizeItems, sanitizeMeta, sanitizePractice, sanitizeProgress, sanitizeSentences, sanitizeSettings, sanitizeTopics,
} from "@/lib/validate";
import type { AppData, Direction, Theme } from "@/lib/types";
import { actions, useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/fields";
import { Card, PageHeader, Segmented } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { RemindersSection } from "@/components/reminders-section";
import { CloudSection } from "@/components/cloud-section";
import { wipeCloud } from "@/lib/cloud/sync";
import { useCloud } from "@/hooks/use-cloud";
import { useAccess } from "@/components/access/access-gate";
import { LinkButton } from "@/components/ui/button";

const LEGACY_BACKUP_APP = "lexis";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="p-6 sm:p-7">
      <h2 className="text-xl font-semibold">{title}</h2>
      {description && <p className="mt-1 max-w-[62ch] text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

export default function SettingsPage() {
  const app = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [newTopic, setNewTopic] = useState("");
  const [reset, setReset] = useState(false);
  const [pending, setPending] = useState<{ data: AppData; name: string } | null>(null);
  const [importError, setImportError] = useState("");
  const cloud = useCloud();
  const access = useAccess();
  const [alsoCloud, setAlsoCloud] = useState(true);
  const { settings } = app;

  const exportJson = () => {
    const payload = {
      app: "kursora", version: 1, exportedAt: new Date().toISOString(),
      data: { items: app.items, progress: app.progress, sentences: app.sentences, activity: app.activity, customTopics: app.customTopics, attempts: app.attempts, practice: app.practice, settings: app.settings },
    };
    downloadText(`kursora-backup-${dayKey()}.json`, JSON.stringify(payload, null, 2), "application/json");
    toast("Backup downloaded");
  };

  const onFile = async (file: File | undefined) => {
    setImportError("");
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      // Backups made before the rename carry the old app id.
      const d = json?.app === "kursora" || json?.app === LEGACY_BACKUP_APP ? json.data : null;
      if (!d || !Array.isArray(d.items)) throw new Error("This file is not a Kursora backup.");
      const items = sanitizeItems(d.items);
      const ids = new Set(items.map((i) => i.id));
      const progress = Object.fromEntries(Object.entries(sanitizeProgress(d.progress)).filter(([id]) => ids.has(id)));
      setPending({
        name: file.name,
        data: {
          items, progress,
          sentences: sanitizeSentences(d.sentences).filter((s) => ids.has(s.itemId)),
          activity: sanitizeActivity(d.activity),
          customTopics: sanitizeTopics(d.customTopics),
          attempts: sanitizeAttempts(d.attempts),
          practice: sanitizePractice(d.practice),
          settings: sanitizeSettings(d.settings),
          meta: sanitizeMeta({ seeded: true, plan: 1 }),
        },
      });
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "The file could not be read.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const themes: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: "system", label: "System", icon: Monitor }, { value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon },
  ];

  return (
    <>
      <PageHeader title="Settings" />
      <div className="space-y-6">
        {access.status === "ok" && access.isAdmin && (
          <Section title="Admin" description="Turn on access after a payment, free devices and create accounts for students.">
            <LinkButton href="/app/admin" variant="primary">Manage accounts</LinkButton>
          </Section>
        )}
        <Section title="Appearance">
          <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-xl bg-surface-2 p-1">
            {themes.map((t) => (
              <button key={t.value} role="radio" aria-checked={settings.theme === t.value} onClick={() => actions.updateSettings({ theme: t.value })} className={`flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium ${settings.theme === t.value ? "bg-surface text-fg ring-1 ring-line" : "text-muted hover:text-fg"}`}>
                <t.icon className="size-4" />{t.label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Study" description="Daily goals drive the Dashboard and Progress pages.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New words per day" htmlFor="s-new"><Input id="s-new" type="number" min={0} max={500} className="num" value={settings.dailyNewGoal} onChange={(e) => actions.updateSettings({ dailyNewGoal: Math.min(500, Math.max(0, Math.round(Number(e.target.value) || 0))) })} /></Field>
            <Field label="Reviews per day" htmlFor="s-rev"><Input id="s-rev" type="number" min={0} max={500} className="num" value={settings.dailyReviewGoal} onChange={(e) => actions.updateSettings({ dailyReviewGoal: Math.min(500, Math.max(0, Math.round(Number(e.target.value) || 0))) })} /></Field>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-8 gap-y-4">
            <div className="space-y-2"><p className="text-[13px] font-medium text-muted">Default flashcard direction</p><Segmented label="Direction" value={settings.direction} onChange={(v: Direction) => actions.updateSettings({ direction: v })} options={[{ value: "en-ru", label: "English → Russian" }, { value: "ru-en", label: "Russian → English" }]} /></div>
            <div className="space-y-2"><p className="text-[13px] font-medium text-muted">Learn mode translation</p><Segmented label="Translation" value={settings.showTranslation ? "show" : "hide"} onChange={(v) => actions.updateSettings({ showTranslation: v === "show" })} options={[{ value: "show", label: "Visible" }, { value: "hide", label: "Hidden until revealed" }]} /></div>
          </div>
        </Section>

        <Section title="Topics" description="Built-in topics are always available. Add your own to organise imports and new words.">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newTopic.trim()) { actions.addTopic(newTopic); toast(`Topic “${newTopic.trim()}” added`); setNewTopic(""); } }}>
            <Input value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="New topic name" aria-label="New topic name" className="max-w-xs" />
            <Button type="submit"><Plus className="size-4" />Add topic</Button>
          </form>
          {app.customTopics.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {app.customTopics.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-surface-2 py-1 pl-3 pr-1.5 text-sm">{t}<button onClick={() => actions.removeTopic(t)} className="rounded p-1 text-subtle hover:text-fg" aria-label={`Remove topic ${t}`}><X className="size-3.5" /></button></span>
              ))}
            </div>
          )}
          <p className="mt-3 text-[13px] text-subtle">Removing a custom topic does not change words already assigned to it.</p>
        </Section>

        <Section title="Account" description="Your progress, test results and recordings are saved to your account and shared between your devices.">
          <CloudSection />
        </Section>

        <Section title="Telegram reminders" description="Spiral repetition: messages through the day with how many words are waiting.">
          <RemindersSection />
        </Section>

        <Section title="Your data" description="Everything is kept in this browser first, so the app also works offline. A JSON backup is a copy you keep yourself, in addition to your account.">
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportJson}><Download className="size-4" />Export JSON backup</Button>
            <Button onClick={() => fileRef.current?.click()}><Upload className="size-4" />Import JSON backup</Button>
            <Button onClick={() => { downloadText("kursora-vocabulary.csv", itemsToCsv(app.items), "text/csv"); toast(`Exported ${app.items.length} entries`); }} disabled={!app.items.length}><Database className="size-4" />Export vocabulary CSV</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose backup file" onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {importError && <p role="alert" className="mt-3 text-sm text-danger">{importError}</p>}
          <p className="mt-4 text-[13px] text-subtle">{app.items.length} entries · {app.sentences.length} sentences · {app.activity.length} activity records · {app.attempts.length} test results</p>
          <div className="mt-6 border-t border-line pt-5">
            <Button variant="danger" onClick={() => setReset(true)}><Trash2 className="size-4" />Reset all data…</Button>
          </div>
        </Section>

        <Section title="How review scheduling works" description="A simple, fixed rule set. There is no hidden model.">
          <ul className="space-y-2.5 text-sm text-muted">
            <li><strong className="text-fg">Again</strong>: due again in {SRS.againMinutes} minutes, and the interval shrinks to 30%. {SRS.lapsesToLearning} fails in a row put the word back in Learning.</li>
            <li><strong className="text-fg">Spiral</strong>: a newly learned word comes back after {SRS.stepHours[0]} hours and again {SRS.stepHours[1]} hours later (on Hard or Easy). Only then do day-long intervals start.</li>
            <li><strong className="text-fg">Hard</strong>: after the spiral the first pass is 1 day, then the interval grows slowly (+1 day or ×1.2).</li>
            <li><strong className="text-fg">Easy</strong>: after the spiral the first pass is {SRS.firstEasyDays} days, then the interval is multiplied by the word&apos;s ease factor (starts at {SRS.startEase}, rises on Easy, falls on Again and Hard).</li>
            <li><strong className="text-fg">Mastered</strong> only when the interval reaches {SRS.masteredDays} days after at least {SRS.masteredSuccesses} successful reviews. Opening a word never changes its status.</li>
            <li><strong className="text-fg">Due today</strong> means the next review date is today or earlier in your local time.</li>
          </ul>
        </Section>
      </div>

      <ConfirmDialog open={reset} onClose={() => setReset(false)} danger confirmLabel="Erase everything" title="Erase all data?" description="This permanently deletes your vocabulary, progress, sentences, mistake journal, test results and settings from this browser. Export a backup first if you might need it." onConfirm={() => { actions.resetAll(); if (cloud.status !== "signed-out" && cloud.email && alsoCloud) void wipeCloud(); toast("All data erased"); }}>
        {cloud.email && (
          <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={alsoCloud} onChange={(e) => setAlsoCloud(e.target.checked)} /><span>Also erase the cloud copy. If you leave this off, your data comes back from the cloud on the next sync.</span></label>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        confirmLabel="Replace my data"
        danger
        title="Replace current data with this backup?"
        description={pending ? `“${pending.name}” contains ${pending.data.items.length} entries, ${pending.data.sentences.length} sentences and ${pending.data.activity.length} activity records. Your current data (${app.items.length} entries) will be overwritten.` : ""}
        onConfirm={() => { if (pending) { actions.replaceAll(pending.data); toast("Backup restored"); } }}
      />
    </>
  );
}
