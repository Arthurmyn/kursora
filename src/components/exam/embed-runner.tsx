"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CircleAlert, Clock, Save } from "lucide-react";
import { uid } from "@/lib/cn";
import { itemFromTest, TEST_TOPIC } from "@/lib/quick-add";
import { getSnapshot } from "@/lib/store";
import { clearStarted, markStarted } from "@/lib/tests/started";
import { bandFor, formatBand, formatDuration, overallBand } from "@/lib/tests/scoring";
import type { EmbeddedTest, ScorePart, TestAttempt } from "@/lib/tests/types";
import { actions } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";

interface Detected {
  correct?: number;
  total?: number;
  band?: number;
  listening?: { correct: number; total?: number; band?: number };
  reading?: { correct: number; total?: number; band?: number };
}

const clampInt = (v: string, max: number) => Math.min(max, Math.max(0, Math.round(Number(v) || 0)));

/**
 * Runs a third-party test page unchanged. It is sandboxed without same-origin access, so the page
 * cannot read Kursora data. The page's score is read through a small injected reporter, and you
 * confirm it before anything is saved.
 */
export function EmbedRunner({ test, onExit }: { test: EmbeddedTest; onExit: () => void }) {
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const [detected, setDetected] = useState<Detected | null>(null);
  const [available, setAvailable] = useState<"checking" | "ok" | "missing">("checking");
  const [saveOpen, setSaveOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => markStarted(test.id), [test.id]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    fetch(test.file, { method: "HEAD" })
      .then((r) => alive && setAvailable(r.ok ? "ok" : "missing"))
      .catch(() => alive && setAvailable("missing"));
    return () => {
      alive = false;
    };
  }, [test.file]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as { source?: string; result?: Detected; type?: string; text?: string; context?: string };
      if (d && d.source === "kursora-reporter" && d.result) setDetected(d.result);
      if (d && d.source === "kursora-ui" && d.type === "save-word") {
        const r = itemFromTest(getSnapshot().items, String(d.text ?? ""), String(d.context ?? ""), `Test: ${test.title}`);
        if ("item" in r) {
          actions.addItems([r.item], `test: ${test.title}`);
          toast(`“${r.item.term}” saved. Translate it in Library → ${TEST_TOPIC}.`);
        } else {
          toast(r.error === "duplicate" ? `“${r.term}” is already in your library` : r.error === "long" ? "Select one word or a short phrase" : "Select a word first", r.error === "duplicate" ? "success" : "error");
        }
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [test.title]);

  const elapsed = Math.floor((now - startedAt) / 1000);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  // A lone "0" on load is not a result: wait for a real score or a few minutes of use.
  const hasResult = !!detected && ((detected.correct ?? 0) > 0 || (detected.listening?.correct ?? 0) > 0 || (detected.reading?.correct ?? 0) > 0 || elapsed > 180);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-bg text-fg">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-bg px-3 sm:px-4">
        <Button variant="ghost" size="sm" onClick={() => (saved ? onExit() : setLeaveOpen(true))}><ArrowLeft className="size-4" />Exit</Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{test.title}</p>
        </div>
        <span className="num hidden items-center gap-1.5 text-sm text-muted sm:flex" title="Time since you opened this test"><Clock className="size-4" />{mm}:{ss}</span>
        {hasResult && !saved && <span className="hidden text-[13px] text-accent-ink md:inline">Result detected</span>}
        <Button variant="primary" size="sm" onClick={() => setSaveOpen(true)} disabled={saved}><Save className="size-4" />{saved ? "Saved" : "Save result"}</Button>
      </header>

      {available === "missing" ? (
        <div className="grid flex-1 place-items-center p-6">
          <div className="max-w-md text-center">
            <CircleAlert className="mx-auto mb-3 size-8 text-warn" />
            <h2 className="text-xl font-semibold">This test is not available here</h2>
            <p className="mt-2 text-sm text-muted">
              {test.localOnly
                ? `“${test.title}” is ${test.sizeMB} MB because it embeds its audio, so it is not part of the online deploy. It opens when you run the app on your own computer (npm run dev).`
                : "The test file could not be loaded."}
            </p>
            <Button className="mt-5" onClick={onExit}>Back</Button>
          </div>
        </div>
      ) : (
        <iframe
          ref={frameRef}
          src={test.file}
          title={test.title}
          className="min-h-0 w-full flex-1 border-0 bg-white"
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock"
          allow="fullscreen; autoplay; clipboard-write"
          allowFullScreen
        />
      )}

      <SaveDialog
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        test={test}
        detected={detected}
        elapsed={elapsed}
        onSaved={() => {
          setSaved(true);
          setSaveOpen(false);
        }}
        onExit={onExit}
        startedAt={startedAt}
      />
      <ConfirmDialog
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Leave without saving?"
        description="Your result for this test has not been saved. Your answers inside the test are not kept either."
        confirmLabel="Leave"
        danger
        onConfirm={onExit}
      />
    </div>
  );
}

function SaveDialog({
  open, onClose, test, detected, elapsed, onSaved, onExit, startedAt,
}: {
  open: boolean; onClose: () => void; test: EmbeddedTest; detected: Detected | null; elapsed: number;
  onSaved: () => void; onExit: () => void; startedAt: number;
}) {
  return (
    <Dialog open={open} onClose={onClose} title="Save your result" description={`${test.title} · ${formatDuration(elapsed)} on the test`}>
      {open && <SaveForm key={String(open)} test={test} detected={detected} elapsed={elapsed} startedAt={startedAt} onSaved={onSaved} onExit={onExit} onCancel={onClose} />}
    </Dialog>
  );
}

function SaveForm({
  test, detected, elapsed, startedAt, onSaved, onExit, onCancel,
}: {
  test: EmbeddedTest; detected: Detected | null; elapsed: number; startedAt: number;
  onSaved: () => void; onExit: () => void; onCancel: () => void;
}) {
  const mock = test.section === "mock";
  const defTotal = detected?.total ?? test.total ?? 40;
  const [correct, setCorrect] = useState(String(detected?.correct ?? ""));
  const [total, setTotal] = useState(String(defTotal));
  const [lc, setLc] = useState(String(detected?.listening?.correct ?? ""));
  const [rc, setRc] = useState(String(detected?.reading?.correct ?? ""));
  const [wb, setWb] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const section = test.section === "mock" ? "mock" : test.section;
  const tot = clampInt(total, 200) || 40;
  const simple = !mock ? bandFor(test.section as "reading" | "listening", clampInt(correct, tot), tot) : null;
  const lPart: ScorePart | null = lc !== "" ? { correct: clampInt(lc, 40), total: 40, band: bandFor("listening", clampInt(lc, 40), 40) } : null;
  const rPart: ScorePart | null = rc !== "" ? { correct: clampInt(rc, 40), total: 40, band: bandFor("reading", clampInt(rc, 40), 40) } : null;
  const wBand = wb !== "" ? Math.min(9, Math.max(0, Math.round(Number(wb) * 2) / 2)) : null;
  const mockBand = overallBand([lPart?.band ?? null, rPart?.band ?? null, wBand]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (mock ? !lPart && !rPart && wBand === null : correct === "") return setError(mock ? "Enter at least one section result." : "Enter how many answers were correct.");
    const finished = startedAt + elapsed * 1000;
    const attempt: TestAttempt = {
      id: uid(),
      section,
      testId: test.id,
      testTitle: test.title,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      durationSec: elapsed,
      limitSec: (test.minutes ?? 0) * 60,
      status: "completed",
      correct: mock ? (lPart?.correct ?? 0) + (rPart?.correct ?? 0) : clampInt(correct, tot),
      total: mock ? (lPart ? 40 : 0) + (rPart ? 40 : 0) : tot,
      band: mock ? mockBand : simple,
      review: [],
      kind: "embedded",
      note: note.trim() || undefined,
      mock: mock ? { listening: lPart, reading: rPart, writingBand: wBand } : undefined,
    };
    actions.addAttempt(attempt);
    const snap = getSnapshot();
    if (!snap.attempts.some((a) => a.id === attempt.id)) return setError("The result could not be saved.");
    clearStarted(test.id);
    toast(snap.storageError ? "Saved, but your browser may not keep it. Export a backup." : "Result saved to your history", snap.storageError ? "error" : "success");
    onSaved();
    onExit();
  };

  return (
    <form onSubmit={save} className="space-y-4 pb-1">
      {detected ? (
        <p className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-[13px] text-accent-ink">The test showed a score and it is filled in below. Check it matches the test before saving.</p>
      ) : (
        <p className="rounded-xl bg-surface-2 px-3.5 py-2.5 text-[13px] text-muted">The score could not be read from this test, so enter it from the test&apos;s result screen.</p>
      )}
      {mock ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Listening (of 40)" htmlFor="s-l"><Input id="s-l" type="number" min={0} max={40} value={lc} onChange={(e) => setLc(e.target.value)} className="num" /></Field>
            <Field label="Reading (of 40)" htmlFor="s-r"><Input id="s-r" type="number" min={0} max={40} value={rc} onChange={(e) => setRc(e.target.value)} className="num" /></Field>
            <Field label="Writing band (optional)" htmlFor="s-w" hint="Your own estimate"><Input id="s-w" type="number" min={0} max={9} step={0.5} value={wb} onChange={(e) => setWb(e.target.value)} className="num" /></Field>
          </div>
          <p className="num text-sm text-muted">Listening {formatBand(lPart?.band ?? null)} · Reading {formatBand(rPart?.band ?? null)} · Writing {formatBand(wBand)} → overall <b className="text-fg">{formatBand(mockBand)}</b></p>
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Correct answers" htmlFor="s-c"><Input id="s-c" type="number" min={0} max={tot} value={correct} onChange={(e) => setCorrect(e.target.value)} className="num" autoFocus /></Field>
            <Field label="Out of" htmlFor="s-t"><Input id="s-t" type="number" min={1} max={200} value={total} onChange={(e) => setTotal(e.target.value)} className="num" /></Field>
          </div>
          <p className="num text-sm text-muted">{tot === 40 ? <>Estimated band <b className="text-fg">{formatBand(simple)}</b></> : "Band is only estimated for 40-question papers."}</p>
        </>
      )}
      <Field label="Notes (optional)" htmlFor="s-n"><Textarea id="s-n" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What went wrong? Which question types?" /></Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">Save result</Button>
      </div>
    </form>
  );
}
