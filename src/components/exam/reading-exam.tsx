"use client";

import "./exam.css";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, Check, Menu, SquarePen, Wifi } from "lucide-react";
import { uid } from "@/lib/cn";
import { itemFromTest, TEST_TOPIC } from "@/lib/quick-add";
import { getSnapshot } from "@/lib/store";
import { clearDraft, mergeHl, readDraft, subtractHl, writeDraft, type Draft, type Hl, type Note } from "@/lib/tests/draft";
import { formatBand, formatDuration, scoreReading } from "@/lib/tests/scoring";
import type { Block, Passage, ReadingTest, TestAttempt } from "@/lib/tests/types";
import { actions } from "@/hooks/use-app";
import { toast } from "@/components/ui/toast";

type Phase = "intro" | "test" | "final" | "results";
type Contrast = "bw" | "wb" | "yb";
type TextSize = "regular" | "large" | "extralarge";
const NONE: Hl[] = [];

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function requestFullscreen() {
  const el = document.documentElement;
  try {
    const r = el.requestFullscreen?.();
    if (r && typeof r.catch === "function") r.catch(() => {});
  } catch {
    /* not allowed: fine */
  }
}

function exitFullscreen() {
  try {
    if (document.fullscreenElement) void document.exitFullscreen();
  } catch {
    /* ignore */
  }
}

function textOffset(el: Element, node: Node, offset: number) {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(node, offset);
  return r.toString().length;
}

/* ---------- passage ---------- */

const PassagePane = memo(function PassagePane({ passage, hls }: { passage: Passage; hls: Hl[] }) {
  return (
    <>
      <div className="passage-title">{passage.title}</div>
      <div className="passage-sub">{passage.sub}</div>
      <div className="passage-time">{passage.time}</div>
      {passage.paras.map((para, p) => {
        const mine = hls.filter((h) => h.p === p).sort((a, b) => a.s - b.s);
        const out: ReactNode[] = [];
        let pos = 0;
        mine.forEach((h, i) => {
          if (h.s > pos) out.push(para.text.slice(pos, h.s));
          out.push(<mark className="hl" key={i}>{para.text.slice(h.s, h.e)}</mark>);
          pos = h.e;
        });
        if (pos < para.text.length) out.push(para.text.slice(pos));
        return (
          <div className="passage-para" key={p}>
            {para.letter && <span className="para-letter">{para.letter}</span>}
            <span className="para-text" data-para={p}>{out}</span>
          </div>
        );
      })}
    </>
  );
});

/* ---------- questions ---------- */

type Answers = Record<number, string>;
interface QProps { answers: Answers; onAnswer: (n: number, v: string) => void }

function Inline({ text, answers, onAnswer }: QProps & { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*|\{\{\d+\}\})/g).map((tok, i) => {
        if (tok.startsWith("**")) return <b key={i}>{tok.slice(2, -2)}</b>;
        const m = tok.match(/^\{\{(\d+)\}\}$/);
        if (m) {
          const n = Number(m[1]);
          return (
            <input key={i} className="answer-input" id={`q${n}`} value={answers[n] ?? ""} placeholder={String(n)} autoComplete="off" spellCheck={false}
              aria-label={`Question ${n}`} onChange={(e) => onAnswer(n, e.target.value)} />
          );
        }
        return <span key={i}>{tok}</span>;
      })}
    </>
  );
}

function QuestionBlock({ block, index, answers, onAnswer }: QProps & { block: Block; index: number }) {
  const qp = { answers, onAnswer };
  switch (block.type) {
    case "instructions":
      return (
        <div className={index > 0 ? "q-instructions spaced" : "q-instructions"}>
          <span className="q-title">{block.title}</span><br /><Inline text={block.text} {...qp} />
        </div>
      );
    case "list":
      return <div className="list-box"><b>{block.title}</b><br />{block.items.map((it, i) => <span key={i}>{it}<br /></span>)}</div>;
    case "select":
      return (
        <>
          {block.items.map(({ n, text }) => (
            <div className="question-row" id={`q${n}`} key={n}>
              <span className="qnum">{n}</span>
              <span className="qtext">{text}</span>
              <select className="answer-select" value={answers[n] ?? ""} aria-label={`Question ${n}`} onChange={(e) => onAnswer(n, e.target.value)}>
                <option value="">--</option>
                {block.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          ))}
        </>
      );
    case "table":
      return (
        <div className="summary-box table-box" style={{ lineHeight: 1.45 }}>
          <table className="completion-table">
            <thead><tr>{block.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>{row.map((cell, c) => <td key={c}><Inline text={cell} {...qp} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "summary":
      return (
        <>
          {block.heading && <div className="section-title">{block.heading}</div>}
          <div className="summary-box"><Inline text={block.text} {...qp} /></div>
        </>
      );
    case "multi": {
      const { start, end } = block;
      const selected = new Set<string>();
      for (let n = start; n <= end; n++) if (answers[n]) selected.add(answers[n]);
      const toggle = (letter: string, checked: boolean) => {
        const next = new Set(selected);
        if (checked) {
          if (next.size >= end - start + 1) return;
          next.add(letter);
        } else next.delete(letter);
        const sorted = [...next].sort();
        for (let n = start; n <= end; n++) onAnswer(n, sorted[n - start] ?? "");
      };
      return (
        <div className="group-card" id={`q${start}`}>
          {Array.from({ length: end - start }, (_, i) => <span className="anchor" id={`q${start + i + 1}`} key={i} />)}
          <div className="mc-question-title"><span className="qnum">{start}–{end}</span><span>{block.title}</span></div>
          <div className="checkbox-options">
            {block.options.map((o) => {
              const letter = o.charAt(0);
              return (
                <label key={o}>
                  <input type="checkbox" checked={selected.has(letter)} onChange={(e) => toggle(letter, e.target.checked)} />{o}
                </label>
              );
            })}
          </div>
        </div>
      );
    }
  }
}

/* ---------- exam ---------- */

export function ReadingExam({ test, onExit }: { test: ReadingTest; onExit: () => void }) {
  const limit = test.minutes * 60;
  const [draft, setDraft] = useState<Draft | null>(() => readDraft(test.id));
  const [openedAt] = useState(() => Date.now());
  const [phase, setPhase] = useState<Phase>("intro");
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [part, setPart] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [notes, setNotes] = useState<Note[]>([]);
  const [highlights, setHighlights] = useState<Record<number, Hl[]>>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuView, setMenuView] = useState<"root" | "contrast" | "textsize">("root");
  const [notesOpen, setNotesOpen] = useState(false);
  const [contrast, setContrast] = useState<Contrast>("bw");
  const [textSize, setTextSize] = useState<TextSize>("regular");
  const [sel, setSel] = useState<{ x: number; y: number; quote: string; context: string; ranges: Hl[] } | null>(null);
  const [result, setResult] = useState<{ attempt: TestAttempt; saved: boolean; persisted: boolean } | null>(null);

  const submittedRef = useRef(false);
  const submitRef = useRef<(s: TestAttempt["status"]) => void>(() => {});
  const passageRef = useRef<HTMLElement>(null);
  const questionsRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const remaining = Math.max(0, limit - Math.floor((now - startedAt) / 1000));
  const cur = test.parts[part];

  const onAnswer = (n: number, v: string) => setAnswers((a) => ({ ...a, [n]: v }));

  const begin = (resume: boolean) => {
    if (resume && draft) {
      setStartedAt(draft.startedAt);
      setAnswers(draft.answers);
      setNotes(draft.notes);
      setHighlights(draft.highlights);
      setPart(Math.min(draft.part, test.parts.length - 1));
    } else {
      clearDraft(test.id);
      setStartedAt(Date.now());
      setAnswers({});
      setNotes([]);
      setHighlights({});
      setPart(0);
    }
    setNow(Date.now());
    submittedRef.current = false;
    setResult(null);
    setPhase("test");
    requestFullscreen();
  };

  const submit = (status: TestAttempt["status"]) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const finished = Date.now();
    const sc = scoreReading(test, answers);
    const attempt: TestAttempt = {
      id: uid(),
      section: "reading",
      testId: test.id,
      testTitle: test.title,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      durationSec: Math.min(limit, Math.max(0, Math.round((finished - startedAt) / 1000))),
      limitSec: limit,
      status,
      correct: sc.correct,
      total: test.total,
      band: sc.band,
      review: sc.review,
    };
    actions.addAttempt(attempt);
    const snap = getSnapshot();
    setResult({ attempt, saved: snap.attempts.some((a) => a.id === attempt.id), persisted: !snap.storageError });
    clearDraft(test.id);
    exitFullscreen();
    setMenuOpen(false);
    setPhase("results");
  };

  useEffect(() => {
    submitRef.current = submit;
  });

  // Countdown from the wall clock, so a refresh does not pause the exam.
  useEffect(() => {
    if (phase !== "test" && phase !== "final") return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n - startedAt >= limit * 1000) submitRef.current("timed-out");
    }, 1000);
    return () => clearInterval(t);
  }, [phase, startedAt, limit]);

  useEffect(() => {
    if (phase !== "test" && phase !== "final") return;
    writeDraft(test.id, { startedAt, answers, notes, highlights, part });
  }, [phase, test.id, startedAt, answers, notes, highlights, part]);

  useEffect(() => {
    if (phase !== "test" && phase !== "final") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);

  useEffect(() => {
    if (passageRef.current) passageRef.current.scrollTop = 0;
    if (questionsRef.current) questionsRef.current.scrollTop = 0;
  }, [part]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".selection-menu")) setSel(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const onSelectEnd = () => {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !s.toString().trim() || !contentRef.current) return setSel(null);
    const range = s.getRangeAt(0);
    if (!contentRef.current.contains(range.commonAncestorContainer)) return setSel(null);
    const ranges: Hl[] = [];
    passageRef.current?.querySelectorAll<HTMLElement>("[data-para]").forEach((el) => {
      if (!range.intersectsNode(el)) return;
      const start = el.contains(range.startContainer) ? textOffset(el, range.startContainer, range.startOffset) : 0;
      const end = el.contains(range.endContainer) ? textOffset(el, range.endContainer, range.endOffset) : (el.textContent ?? "").length;
      if (end > start) ranges.push({ p: Number(el.dataset.para), s: start, e: end });
    });
    const rect = range.getBoundingClientRect();
    setSel({ x: Math.min(Math.max(8, rect.left), window.innerWidth - 230), y: Math.min(rect.bottom + 6, window.innerHeight - 50), quote: s.toString().trim().slice(0, 400), context: (range.commonAncestorContainer instanceof Element ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement)?.closest("p,li,td,[data-para]")?.textContent ?? "", ranges });
  };

  const saveWord = (text: string, context: string) => {
    const r = itemFromTest(getSnapshot().items, text, context, `Test: ${test.title}`);
    if ("item" in r) {
      actions.addItems([r.item], `test: ${test.title}`);
      toast(`“${r.item.term}” saved. Translate it in Library → ${TEST_TOPIC}.`);
    } else toast(r.error === "duplicate" ? `“${r.term}” is already in your library` : r.error === "long" ? "Select one word or a short phrase" : "Select a word first", r.error === "duplicate" ? "success" : "error");
  };

  const dropSelection = () => {
    window.getSelection()?.removeAllRanges();
    setSel(null);
  };

  const answered = (p: number) => {
    const [a, b] = test.parts[p].range;
    let c = 0;
    for (let n = a; n <= b; n++) if ((answers[n] ?? "").trim()) c++;
    return c;
  };
  const totalAnswered = test.parts.reduce((t, _, i) => t + answered(i), 0);

  const jump = (n: number) => document.getElementById(`q${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  const cls = ["ielts", contrast !== "bw" ? `contrast-${contrast}` : "", textSize !== "regular" ? `textsize-${textSize}` : ""].filter(Boolean).join(" ");

  /* ---- intro ---- */
  if (phase === "intro") {
    const left = draft ? Math.max(0, limit - Math.floor((openedAt - draft.startedAt) / 1000)) : 0;
    return (
      <div className={cls}>
        <div className="center-screen">
          <div className="card">
            <div className="ielts-logo">IELTS</div>
            <h1>{test.title}</h1>
            <div className="sub">Reading · {test.subtitle}<br />Source file: {test.source}</div>
            <ul>
              <li>{test.minutes} minutes, {test.total} questions, {test.parts.length} passages.</li>
              <li>Select text in a passage to highlight it or add a note.</li>
              <li>Answers are saved as you go. If the page reloads, you can resume and the clock will have kept running.</li>
              <li>Your score and the time you took are saved to your history when you submit.</li>
            </ul>
            {draft && (
              <p style={{ fontSize: 13, background: "#fff7e0", padding: "8px 10px", borderRadius: 3, marginBottom: 16 }}>
                You have an unfinished attempt{left > 0 ? ` with ${Math.ceil(left / 60)} min left` : ", and its time is up. Resuming submits the answers you saved"}.
              </p>
            )}
            <div className="row">
              {draft ? (
                <>
                  <button className="btn red" onClick={() => begin(true)}>{left > 0 ? "Resume test" : "Submit saved answers"}</button>
                  <button className="btn" onClick={() => { clearDraft(test.id); setDraft(null); }}>Discard and start over</button>
                </>
              ) : (
                <button className="btn red" onClick={() => begin(false)}>Start test</button>
              )}
              <button className="btn" onClick={onExit}>Back</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---- results ---- */
  if (phase === "results" && result) {
    const { attempt } = result;
    return (
      <div className={cls}>
        <div className="topbar">
          <div className="topbar-left"><span className="ielts-logo">IELTS</span><div className="taker-id-block"><div className="label">{test.title}</div><div>Reading</div></div></div>
        </div>
        <div className="results-wrap">
          <h1>Test Results</h1>
          <p style={{ fontSize: 13, color: "#555" }}>
            Started {new Date(attempt.startedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · time used {formatDuration(attempt.durationSec)}
            {attempt.status === "timed-out" ? " · time ran out" : ""}
          </p>
          {result.saved && result.persisted ? (
            <span className="saved-note ok">Saved to your Reading history.</span>
          ) : result.saved ? (
            <span className="saved-note err">Shown here, but your browser could not store it. Export a backup before closing.</span>
          ) : (
            <span className="saved-note err">This result could not be saved.</span>
          )}
          <div className="score-summary">
            <div className="score-box"><div className="num">{attempt.correct}</div><div className="lbl">Correct</div></div>
            <div className="score-box"><div className="num">{attempt.total}</div><div className="lbl">Total questions</div></div>
            <div className="score-box"><div className="num">{formatBand(attempt.band)}</div><div className="lbl">Estimated band (Academic)</div></div>
          </div>
          <table className="review-table">
            <thead><tr><th style={{ width: 60 }}>Q#</th><th>Your answer</th><th>Correct answer</th><th style={{ width: 110 }}>Result</th></tr></thead>
            <tbody>
              {attempt.review.map((r) => (
                <tr key={r.n}>
                  <td>{r.n}</td>
                  <td>{r.user ? r.user : <i style={{ color: "#999" }}>(no answer)</i>}</td>
                  <td>{r.key}</td>
                  <td>{r.ok ? <span className="ok">✔ Correct</span> : <span className="no">✘ Incorrect</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row" style={{ display: "flex", gap: 10, margin: "22px 0 40px" }}>
            <button className="btn primary" onClick={onExit}>Back to Reading</button>
            <button className="btn" onClick={() => { setDraft(null); setPhase("intro"); }}>Retake this test</button>
          </div>
        </div>
      </div>
    );
  }

  /* ---- final (submission) ---- */
  if (phase === "final") {
    const left = test.total - totalAnswered;
    return (
      <div className={cls}>
        <div className="topbar">
          <div className="topbar-left"><span className="ielts-logo">IELTS</span><div className="taker-id-block"><div className="label">{test.title}</div><div className={`timer-status${remaining <= 300 ? " low" : ""}`}>{mmss(remaining)}</div></div></div>
          <div className="topbar-right">
            <button className="final-action-btn" onClick={() => setPhase("test")}>← Back to test</button>
            <button className="final-action-btn primary" onClick={() => submit("completed")}>Submit ✈</button>
          </div>
        </div>
        <div className="transition-body">
          <div>Click Submit to hand in your answers and see your result.</div>
          <div style={{ color: left > 0 ? "#d2122e" : "#148a3b", fontWeight: 700 }}>
            {left > 0 ? `${left} ${left === 1 ? "question is" : "questions are"} unanswered.` : "All questions are answered."}
          </div>
        </div>
        <div className="bottombar">
          {test.parts.map((p, i) => (
            <div className="part-nav-group" key={i}>
              <span className="part-label">Passage {i + 1}</span><span className="part-count">{answered(i)} of {p.range[1] - p.range[0] + 1}</span>
            </div>
          ))}
          <button className="submit-check dark" onClick={() => submit("completed")} aria-label="Submit"><Check size={18} /></button>
        </div>
      </div>
    );
  }

  /* ---- test ---- */
  return (
    <div className={cls}>
      <header className="topbar">
        <div className="topbar-left">
          <span className="ielts-logo">IELTS</span>
          <div className="taker-id-block">
            <div className="label">{test.title}</div>
            <div className={`timer-status${remaining <= 300 ? " low" : ""}`} aria-live="off">{mmss(remaining)}</div>
          </div>
        </div>
        <div className="topbar-right">
          <span className="icon-btn" aria-hidden><Wifi /></span>
          <span className="icon-btn" aria-hidden><Bell /></span>
          <button className="icon-btn" title="Menu" aria-label="Menu" onClick={() => { setMenuView("root"); setMenuOpen(true); }}><Menu /></button>
          <button className="icon-btn" title="Notes" aria-label="Notes" onClick={() => setNotesOpen((o) => !o)}><SquarePen /></button>
        </div>
      </header>

      <div className="main-wrap">
        <div className="content-wrap" ref={contentRef} onMouseUp={onSelectEnd}>
          <main className="passage-pane" ref={passageRef}><PassagePane passage={cur.passage} hls={highlights[part] ?? NONE} /></main>
          <aside className="questions-pane" ref={questionsRef}>
            <div className="part-banner"><b>Reading Passage {part + 1}</b><div className="instr">Answer questions {cur.range[0]}–{cur.range[1]}.</div></div>
            {cur.blocks.map((b, i) => <QuestionBlock key={i} block={b} index={i} answers={answers} onAnswer={onAnswer} />)}
          </aside>
        </div>

        <aside className={`notes-panel${notesOpen ? " open" : ""}`}>
          <div className="notes-title">Notes</div>
          {notes.length === 0 ? (
            <div className="notes-empty">Your private notes will appear here.<br /><br />Select text to add a note or highlight it.</div>
          ) : notes.map((n) => (
            <div className="note-entry" key={n.id}>
              <div className="note-quote">“{n.quote}”</div>
              <textarea value={n.text} placeholder="Write a note…" aria-label="Note text" onChange={(e) => setNotes((l) => l.map((x) => (x.id === n.id ? { ...x, text: e.target.value } : x)))} />
              <button className="note-del" onClick={() => setNotes((l) => l.filter((x) => x.id !== n.id))}>Delete note</button>
            </div>
          ))}
        </aside>

        <div className={`menu-overlay${menuOpen ? " open" : ""}`}>
          <div className="menu-header">
            <button className={`menu-back${menuView !== "root" ? " show" : ""}`} onClick={() => setMenuView("root")}>‹ Options</button>
            <div className="menu-title">{menuView === "root" ? "Options" : menuView === "contrast" ? "Contrast" : "Text size"}</div>
            <button className="menu-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">✕</button>
          </div>
          <div className="menu-body">
            {menuView === "root" && (
              <>
                <button className="menu-item danger" onClick={() => { setMenuOpen(false); setPhase("final"); }}><span>Go to submission page</span><span>›</span></button>
                <button className="menu-item" onClick={() => setMenuView("contrast")}><span>Contrast</span><span>›</span></button>
                <button className="menu-item" onClick={() => setMenuView("textsize")}><span>Text size</span><span>›</span></button>
                <button className="menu-item" onClick={() => { exitFullscreen(); onExit(); }}><span>Leave for now (your answers stay saved)</span><span>›</span></button>
              </>
            )}
            {menuView === "contrast" && ([["bw", "Black on white"], ["wb", "White on black"], ["yb", "Yellow on black"]] as const).map(([v, l]) => (
              <button key={v} className="option-row" onClick={() => setContrast(v)}><span><span className="check">{contrast === v ? "✔" : ""}</span> {l}</span></button>
            ))}
            {menuView === "textsize" && ([["regular", "Regular"], ["large", "Large"], ["extralarge", "Extra large"]] as const).map(([v, l]) => (
              <button key={v} className="option-row" onClick={() => setTextSize(v)}><span><span className="check">{textSize === v ? "✔" : ""}</span> {l}</span></button>
            ))}
          </div>
        </div>
      </div>

      {sel && (
        <div className="selection-menu" style={{ left: sel.x, top: sel.y }} role="menu">
          {sel.ranges.length > 0 && (
            <>
              <button onClick={() => { setHighlights((h) => ({ ...h, [part]: mergeHl([...(h[part] ?? []), ...sel.ranges]) })); dropSelection(); }}>Highlight</button>
              <button onClick={() => { setHighlights((h) => ({ ...h, [part]: subtractHl(h[part] ?? [], sel.ranges) })); dropSelection(); }}>Clear</button>
            </>
          )}
          <button onClick={() => { setNotes((l) => [...l, { id: uid(), quote: sel.quote, text: "" }]); setNotesOpen(true); dropSelection(); }}>Note</button>
          <button onClick={() => { saveWord(sel.quote, sel.context); dropSelection(); }}>Save word</button>
        </div>
      )}

      <footer className="bottombar">
        {test.parts.map((p, i) =>
          i === part ? (
            <div className="part-nav-group" key={i}>
              <span className="part-label active">Passage {i + 1}</span>
              {Array.from({ length: p.range[1] - p.range[0] + 1 }, (_, k) => p.range[0] + k).map((n) => (
                <button key={n} className={`qnum-btn${(answers[n] ?? "").trim() ? " answered" : ""}`} onClick={() => jump(n)} aria-label={`Go to question ${n}`}>{n}</button>
              ))}
            </div>
          ) : (
            <div className="part-nav-group" key={i}>
              <button className="part-label" onClick={() => setPart(i)}>Passage {i + 1}</button>
              <span className="part-count">{answered(i)} of {p.range[1] - p.range[0] + 1}</span>
            </div>
          ),
        )}
        <button className="submit-check" onClick={() => setPhase("final")} aria-label="Go to submission page"><Check size={18} /></button>
      </footer>
    </div>
  );
}
