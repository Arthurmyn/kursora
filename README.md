# Lexis: personal IELTS vocabulary trainer

A frontend-only vocabulary app built with Next.js (App Router), TypeScript and Tailwind CSS.
Learn a word, read an example, write your own sentence, review with flashcards, repeat.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production
npm run lint
```

## Data lives in your browser

All data (vocabulary, progress, review schedule, sentences, mistake journal, goals, settings)
is stored in this browser's `localStorage` under keys prefixed `lexis:`.
There is no backend, account, or sync. Data is **not shared between devices or browsers**,
and clearing site data erases it. Use **Settings → Export JSON backup** regularly.

- Sample vocabulary (x
- JSON export/import, CSV export of the vocabulary, and a confirmed full reset are in Settings.

## Structure

- `src/lib/` pure logic: `store.ts` (localStorage-backed external store), `actions.ts` (state transitions),
  `srs.ts` (scheduling), `stats.ts` (selectors), `validate.ts` (sanitising stored data), `pdf.ts` / `parse-entries.ts` / `csv.ts` (import).
- `src/components/` UI (`ui/` primitives, `study/`, `vocab/`, `import/`, `layout/`).
- `src/app/` pages: Dashboard, Learn, Library (+ Import), Flashcards, Review, Sentence practice, Mistake journal, Progress, Settings.

## Limits

- No grammar checking or AI: you compare your sentence with the example and rate it yourself.
- PDF import is heuristic. It reads selectable text and matches English terms with Russian text; scanned PDFs need OCR first. Always review before importing; CSV is the reliable alternative.
