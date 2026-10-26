"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, Download, FileText, FileUp, LoaderCircle, TriangleAlert } from "lucide-react";
import { csvTemplate, downloadText, parseCsv } from "@/lib/csv";
import { extractPdfText, type PdfText } from "@/lib/pdf";
import { csvToDrafts, parseLines, type Draft } from "@/lib/parse-entries";
import { ImportReview } from "@/components/import/import-review";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Segmented } from "@/components/ui/misc";

type Phase =
  | { kind: "idle" }
  | { kind: "working"; label: string }
  | { kind: "error"; message: string }
  | { kind: "review"; drafts: Draft[]; fileName: string; origin: "pdf" | "csv"; text?: PdfText; unparsed?: number };

export default function ImportPage() {
  const [mode, setMode] = useState<"pdf" | "csv">("pdf");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const reset = () => setPhase({ kind: "idle" });

  const handle = async (file: File | undefined) => {
    if (!file) return;
    if (mode === "pdf") {
      if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return setPhase({ kind: "error", message: "That file is not a PDF." });
      setPhase({ kind: "working", label: "Reading PDF…" });
      try {
        const text = await extractPdfText(file, (p, t) => setPhase({ kind: "working", label: `Reading page ${p} of ${t}…` }));
        if (text.lines.length === 0) {
          return setPhase({ kind: "error", message: "No selectable text was found. This PDF is probably scanned images. Convert it with OCR first, or import a CSV instead." });
        }
        const { drafts, unparsed } = parseLines(text.lines);
        setPhase({ kind: "review", drafts, fileName: file.name, origin: "pdf", text, unparsed });
      } catch (e) {
        setPhase({ kind: "error", message: `The PDF could not be read${e instanceof Error ? `: ${e.message}` : "."}` });
      }
    } else {
      try {
        const res = parseCsv(await file.text(), file.name);
        if (res.error) return setPhase({ kind: "error", message: res.error });
        if (!res.items.length) return setPhase({ kind: "error", message: "The CSV has no rows with a term." });
        setPhase({ kind: "review", drafts: csvToDrafts(res.items), fileName: file.name, origin: "csv", unparsed: res.skipped });
      } catch {
        setPhase({ kind: "error", message: "The CSV file could not be read." });
      }
    }
  };

  return (
    <>
      <Link href="/library" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" />Library</Link>
      <PageHeader title="Import vocabulary" description="Everything is processed in your browser. Files are never uploaded." />

      {phase.kind !== "review" && (
        <div className="mx-auto max-w-2xl space-y-5">
          <Segmented label="File type" value={mode} onChange={(m) => { setMode(m); reset(); }} options={[{ value: "pdf", label: "PDF" }, { value: "csv", label: "CSV" }]} />
          <input ref={input} type="file" accept={mode === "pdf" ? "application/pdf,.pdf" : ".csv,text/csv"} className="sr-only" aria-label={`Choose ${mode.toUpperCase()} file`} onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ""; }} />
          <button
            onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files[0]); }}
            disabled={phase.kind === "working"}
            className={`flex w-full flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center transition-colors ${dragging ? "border-accent bg-accent-soft" : "border-line-strong hover:bg-surface-2"}`}
          >
            {phase.kind === "working" ? <LoaderCircle className="mb-3 size-7 animate-spin text-accent" /> : mode === "pdf" ? <FileText className="mb-3 size-7 text-subtle" /> : <FileUp className="mb-3 size-7 text-subtle" />}
            <span className="font-serif text-lg font-semibold">{phase.kind === "working" ? phase.label : `Choose a ${mode.toUpperCase()} file`}</span>
            {phase.kind !== "working" && <span className="mt-1 text-sm text-muted">or drop it here</span>}
          </button>
          {phase.kind === "error" && (
            <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"><TriangleAlert className="mt-0.5 size-4 shrink-0" />{phase.message}</p>
          )}
          <Card className="p-5 text-sm text-muted">
            {mode === "pdf" ? (
              <>
                <p className="mb-2 font-medium text-fg">How PDF import works</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Text is read from the PDF line by line, then matched to entries that pair an English term with Russian text (for example <em>term — перевод</em>, a table row, or a numbered list).</li>
                  <li>Layouts differ, so nothing is imported until you review, edit, and approve each entry.</li>
                  <li>If your layout is not recognised, use a CSV instead, or add entries by hand in the review step.</li>
                </ul>
              </>
            ) : (
              <>
                <p className="mb-2 font-medium text-fg">CSV format</p>
                <p>First row must contain headers. Required: <code className="rounded bg-surface-2 px-1">term</code>. Recommended: <code className="rounded bg-surface-2 px-1">translation</code>, <code className="rounded bg-surface-2 px-1">example</code>. Optional: ipa, pos, level, topic, type, definition, collocations (separated by ;), synonyms, antonyms, notes, source, page.</p>
                <Button size="sm" className="mt-3" onClick={() => downloadText("lexis-template.csv", csvTemplate(), "text/csv")}><Download className="size-4" />Download template</Button>
              </>
            )}
          </Card>
        </div>
      )}

      {phase.kind === "review" && (
        <div className="space-y-6">
          <Card className="p-5">
            <p className="font-medium">{phase.fileName}</p>
            <p className="mt-1 text-sm text-muted">
              {phase.origin === "pdf" && phase.text ? `${phase.text.pages} ${phase.text.pages === 1 ? "page" : "pages"}, ${phase.text.lines.length} text lines. ` : ""}
              {phase.drafts.length === 0 ? "No entries were recognised automatically." : `${phase.drafts.length} candidate ${phase.drafts.length === 1 ? "entry" : "entries"} found.`}
              {phase.unparsed ? ` ${phase.unparsed} ${phase.origin === "pdf" ? "lines" : "rows"} could not be used.` : ""}
            </p>
            {phase.text && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-accent-ink">Preview extracted text</summary>
                <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-surface-2 p-4 text-xs leading-relaxed">
                  {phase.text.lines.slice(0, 600).map((l) => `p${l.page}  ${l.text.replace(/\t/g, "  ⇥  ")}`).join("\n")}
                  {phase.text.lines.length > 600 ? `\n… ${phase.text.lines.length - 600} more lines` : ""}
                </pre>
              </details>
            )}
          </Card>
          {phase.drafts.length === 0 && (
            <p role="status" className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">Nothing could be matched automatically. Add entries manually below, or go back and try a CSV.</p>
          )}
          <ImportReview initial={phase.drafts} fileName={phase.fileName} origin={phase.origin} onReset={reset} />
        </div>
      )}
    </>
  );
}
