"use client";

import "./exam.css";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { uid } from "@/lib/cn";
import { clearRaw, readRaw, writeRaw } from "@/lib/tests/draft";
import { getSnapshot } from "@/lib/store";
import { formatDuration } from "@/lib/tests/scoring";
import type { TestAttempt, WritingTask, WritingTest } from "@/lib/tests/types";
import { actions } from "@/hooks/use-app";

type Mode = "full" | "1" | "2";
type Phase = "intro" | "test" | "results";
interface WDraft { startedAt: number; mode: Mode; texts: { 1: string; 2: string }; task: 1 | 2 }

const wc = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const LIMIT: Record<Mode, number> = { full: 3600, "1": 1200, "2": 2400 };
const MODE_LABEL: Record<Mode, string> = { full: "Full writing test · Task 1 and Task 2 · 60 min", "1": "Task 1 only · 20 min", "2": "Task 2 only · 40 min" };
const dkey = (id: string) => `kursora:draft:${id}`;

const CHECK: Record<1 | 2, string[]> = {
  1: ["An overview paragraph with the main trends or stages", "Key features selected and compared, not every number", "Figures and units are accurate", "No personal opinion", "At least 150 words"],
  2: ["A clear position or answer to every part of the question", "One main idea per paragraph, each with a reason or example", "Linking that is natural, not mechanical", "A short conclusion", "At least 250 words"],
};

/** Writing: prompt on the left, editor on the right, timer and live word count. Kursora does not grade the text. */
export function WritingExam({ test, onExit }: { test: WritingTest; onExit: () => void }) {
  const [draft, setDraft] = useState<WDraft | null>(() => readRaw<WDraft>(dkey(test.id)));
  const [phase, setPhase] = useState<Phase>("intro");
  const [mode, setMode] = useState<Mode>("full");
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [task, setTask] = useState<1 | 2>(1);
  const [texts, setTexts] = useState({ 1: "", 2: "" });
  const [band, setBand] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<null | "ok" | "err">(null);
  const [usedSec, setUsedSec] = useState(0);
  const [openedAt] = useState(() => Date.now());
  const submitRef = useRef<() => void>(() => {});

  const limit = LIMIT[mode];
  const remaining = Math.max(0, limit - Math.floor((now - startedAt) / 1000));
  const tasks: (1 | 2)[] = mode === "full" ? [1, 2] : [Number(mode) as 1 | 2];
  const spec = (n: 1 | 2): WritingTask => (n === 1 ? test.task1 : test.task2);
  const cur = spec(task);

  const begin = (m: Mode, resume?: WDraft) => {
    const d = resume;
    setMode(m);
    setStartedAt(d?.startedAt ?? Date.now());
    setNow(Date.now());
    setTexts(d?.texts ?? { 1: "", 2: "" });
    setTask(d?.task ?? (m === "2" ? 2 : 1));
    setSaved(null);
    setPhase("test");
    try {
      void document.documentElement.requestFullscreen?.()?.catch(() => {});
    } catch {
      /* optional */
    }
  };

  const finish = () => {
    setUsedSec(Math.min(limit, Math.max(0, Math.round((Date.now() - startedAt) / 1000))));
    if (document.fullscreenElement) void document.exitFullscreen();
    setPhase("results");
  };

  useEffect(() => {
    submitRef.current = finish;
  });

  useEffect(() => {
    if (phase !== "test") return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n - startedAt >= limit * 1000) submitRef.current();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, startedAt, limit]);

  useEffect(() => {
    if (phase === "test") writeRaw<WDraft>(dkey(test.id), { startedAt, mode, texts, task });
  }, [phase, test.id, startedAt, mode, texts, task]);

  useEffect(() => {
    if (phase !== "test") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);

  const save = () => {
    const finished = startedAt + usedSec * 1000;
    const b = band === "" ? null : Math.min(9, Math.max(0, Math.round(Number(band) * 2) / 2));
    const attempt: TestAttempt = {
      id: uid(),
      section: "writing",
      testId: test.id,
      testTitle: `${test.title}${mode === "full" ? "" : ` · Task ${mode}`}`,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      durationSec: usedSec,
      limitSec: limit,
      status: usedSec >= limit ? "timed-out" : "completed",
      correct: 0,
      total: 0,
      band: b,
      review: [],
      kind: "native",
      note: note.trim() || undefined,
      essays: tasks.map((n) => ({ task: n, words: wc(texts[n]), text: texts[n] })),
    };
    actions.addAttempt(attempt);
    const snap = getSnapshot();
    const ok = snap.attempts.some((a) => a.id === attempt.id);
    setSaved(ok && !snap.storageError ? "ok" : "err");
    if (ok) clearRaw(dkey(test.id));
  };

  /* ---- intro ---- */
  if (phase === "intro") {
    const left = draft ? Math.max(0, LIMIT[draft.mode] - Math.floor((openedAt - draft.startedAt) / 1000)) : 0;
    return (
      <div className="ielts">
        <div className="center-screen">
          <div className="card">
            <div className="ielts-logo">IELTS</div>
            <h1>{test.title}</h1>
            <div className="sub">Academic Writing</div>
            <ul>
              <li>Your text is saved in this browser as you type.</li>
              <li>The timer keeps running if you reload the page.</li>
              <li>Kursora does not grade your writing. After submitting you get a checklist to review it yourself.</li>
            </ul>
            {draft && (
              <p style={{ fontSize: 13, background: "#fff7e0", padding: "8px 10px", borderRadius: 3, marginBottom: 16 }}>
                You have an unfinished attempt{left > 0 ? ` with ${Math.ceil(left / 60)} min left` : ", and its time is up. Resuming opens your saved text"}.
              </p>
            )}
            <div className="row" style={{ flexDirection: "column" }}>
              {draft && <button className="btn red" onClick={() => begin(draft.mode, draft)}>Resume your attempt ({MODE_LABEL[draft.mode].split(" · ")[0]})</button>}
              {draft && <button className="btn" onClick={() => { clearRaw(dkey(test.id)); setDraft(null); }}>Discard it and start over</button>}
              {!draft && (["full", "1", "2"] as Mode[]).map((m) => (
                <button key={m} className={`btn ${m === "full" ? "red" : ""}`} onClick={() => begin(m)}>{MODE_LABEL[m]}</button>
              ))}
              <button className="btn" onClick={onExit}>Back</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---- results ---- */
  if (phase === "results") {
    return (
      <div className="ielts">
        <div className="topbar"><div className="topbar-left"><span className="ielts-logo">IELTS</span><div className="taker-id-block"><div className="label">{test.title}</div><div>Writing</div></div></div></div>
        <div className="results-wrap">
          <h1>Your writing</h1>
          <p style={{ fontSize: 13, color: "#555" }}>Time used {formatDuration(usedSec)}{usedSec >= limit ? " · time ran out" : ""}. Kursora cannot grade writing, so review it yourself against the checklist or share it with a teacher.</p>
          {tasks.map((n) => {
            const w = wc(texts[n]);
            const under = w < spec(n).minWords;
            return (
              <div key={n} style={{ marginTop: 22 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>Task {n} · <span style={{ color: under ? "#d2122e" : "#148a3b" }}>{w} words</span> <span style={{ color: "#777", fontWeight: 400 }}>(minimum {spec(n).minWords})</span></h3>
                <p style={{ whiteSpace: "pre-wrap", background: "#f6f6f6", padding: 14, borderRadius: 4, fontSize: 14, lineHeight: 1.65, margin: "0 0 10px" }}>{texts[n] || "(nothing written)"}</p>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: "#444", lineHeight: 1.7 }}>{CHECK[n].map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            );
          })}
          <div style={{ marginTop: 26, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>
            <label style={{ fontSize: 13 }}>Your own band estimate (optional)<br /><input className="answer-input" type="number" min={0} max={9} step={0.5} value={band} onChange={(e) => setBand(e.target.value)} style={{ marginTop: 4, width: 120 }} /></label>
            <label style={{ fontSize: 13, flex: 1, minWidth: 220 }}>Notes (optional)<br /><input className="answer-input" value={note} onChange={(e) => setNote(e.target.value)} style={{ marginTop: 4, width: "100%", textAlign: "left" }} /></label>
          </div>
          {saved === "ok" && <p className="saved-note ok" style={{ marginTop: 14 }}>Saved to your Writing history.</p>}
          {saved === "err" && <p className="saved-note err" style={{ marginTop: 14 }}>It could not be saved to your browser storage. Copy your text before closing this page.</p>}
          <div style={{ display: "flex", gap: 10, margin: "20px 0 40px" }}>
            {saved !== "ok" && <button className="btn primary" onClick={save}>Save to history</button>}
            <button className="btn" onClick={onExit}>{saved === "ok" ? "Back to Writing" : "Leave without saving"}</button>
          </div>
        </div>
      </div>
    );
  }

  /* ---- test ---- */
  const words = wc(texts[task]);
  return (
    <div className="ielts">
      <header className="topbar">
        <div className="topbar-left">
          <span className="ielts-logo">IELTS</span>
          <div className="taker-id-block"><div className="label">{test.title}</div><div className={`timer-status${remaining <= 300 ? " low" : ""}`}>{mmss(remaining)}</div></div>
        </div>
        <div className="topbar-right"><button className="final-action-btn primary" onClick={finish}>Submit ✈</button></div>
      </header>
      <div className="main-wrap">
        <div className="content-wrap">
          <main className="passage-pane">
            <div className="part-banner"><b>Writing Task {task}</b><div className="instr">You should spend about {cur.minutes} minutes on this task.</div></div>
            {cur.prompt.map((p, i) => <p key={i} style={{ margin: "0 0 12px" }}>{p}</p>)}
            {task === 1 && cur.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cur.image} alt="Task 1 chart, table or diagram" style={{ maxWidth: "100%", border: "1px solid #ddd", margin: "6px 0 14px" }} />
            )}
            {task === 1 && cur.instruction && <p style={{ margin: "0 0 12px" }}>{cur.instruction}</p>}
            <p style={{ fontWeight: 700 }}>Write at least {cur.minWords} words.</p>
          </main>
          <aside className="questions-pane" style={{ display: "flex", flexDirection: "column", padding: 0 }}>
            <textarea
              value={texts[task]}
              onChange={(e) => setTexts((t) => ({ ...t, [task]: e.target.value }))}
              spellCheck={false}
              autoFocus
              aria-label={`Your Task ${task} answer`}
              placeholder="Type your answer here…"
              style={{ flex: 1, minHeight: 0, resize: "none", border: 0, outline: "none", padding: "22px 26px", font: "inherit", lineHeight: 1.7, background: "transparent", color: "inherit" }}
            />
            <div style={{ borderTop: "1px solid #ddd", padding: "8px 26px", fontSize: 13, color: words >= cur.minWords ? "#148a3b" : "#555" }}>Word count: <b>{words}</b></div>
          </aside>
        </div>
      </div>
      <footer className="bottombar">
        {tasks.map((n) => (
          <div className="part-nav-group" key={n}>
            <button className={`part-label${task === n ? " active" : ""}`} onClick={() => setTask(n)}>Task {n}</button>
            <span className="part-count">{wc(texts[n])} words</span>
          </div>
        ))}
        <button className="submit-check" onClick={finish} aria-label="Submit"><Check size={18} /></button>
      </footer>
    </div>
  );
}
