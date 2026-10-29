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

## Practice tests (Listening / Reading / Writing / Speaking)

Each section page lists its tests, lets you pick one, and keeps a history of results with the date, time used, score and band.
Only **Reading** has a test so far (`src/data/tests/reading-full-1.json`). It opens in a full-screen, IELTS computer-delivered layout:
60-minute countdown, passage and questions side by side, highlight and notes, contrast and text-size options, a submission page and a review table.

- Answers are saved as a draft while you work. After a reload you can resume, and the clock has kept running.
- Results are stored in `localStorage` (`lexis:attempts`) and included in JSON export/import.
- Add another reading test from an HTML file: `python3 scripts/build-reading-test.py "reading/FILE.html" <id> "<title>"`, then register it in `src/lib/tests/registry.ts`.
- The band is an estimate from the standard Academic Reading conversion table.

## Structure

- `src/lib/` pure logic: `store.ts` (localStorage-backed external store), `actions.ts` (state transitions),
  `srs.ts` (scheduling), `stats.ts` (selectors), `validate.ts` (sanitising stored data), `pdf.ts` / `parse-entries.ts` / `csv.ts` (import).
- `src/components/` UI (`ui/` primitives, `study/`, `vocab/`, `import/`, `layout/`).
- `src/app/` pages: Dashboard, Learn, Library (+ Import), Flashcards, Review, Sentence practice, Mistake journal, Progress, Settings.

## Limits

- No grammar checking or AI: you compare your sentence with the example and rate it yourself.
- PDF import is heuristic. It reads selectable text and matches English terms with Russian text; scanned PDFs need OCR first. Always review before importing; CSV is the reliable alternative.
