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

## Practice tests

Sidebar → **Tests**: Listening, Reading, Writing, Speaking and Full Mock Test. Each page has a test picker and a history with date, time used, score and band.

- **Reading** has one test scored by Lexis (`src/data/tests/reading-full-1.json`: highlight, notes, contrast, timer, answer review, resumable draft) plus the imported tests below.
- **Listening / Reading / Full Mock**: ~90 third-party HTML tests are run **unchanged** in a sandboxed frame (`/exam/embed`). The frame cannot touch Lexis data. A small injected script reads the score the test shows (`public/lexis-reporter.js`); you confirm it, or type it in, and Lexis saves it with the date and time spent. Each test keeps its author's own password screen.
- **Writing**: five mocks with Task 1 charts and Task 2 prompts, a 60-minute (or per-task) timer, live word count, resumable draft and saved essays. Lexis does not grade writing; you can add your own band estimate. Task 1 handbooks are under Study materials.
- **Speaking**: Part 1 topics, Part 2 cue cards (1 min preparation, up to 2 min recorded) and Part 3 questions, with a voice recorder, level meter and playback. Recordings are stored in IndexedDB (this browser only, not part of the JSON backup). Original guide PDFs open from each topic.

Importing material from `Full-files.zip` (kept out of git):

```bash
python3 scripts/import-full-files.py Full-files.zip   # tests -> public/tests, catalogue -> src/data/tests/embedded.json
python3 scripts/build-speaking.py Full-files.zip      # questions -> src/data/speaking.json, guides -> public/speaking-guides
python3 scripts/build-writing.py Full-files.zip       # tasks -> src/data/writing.json, materials -> public/materials
```

Test files over 4 MB embed their audio. They are copied to `public/tests-local/` (gitignored), so they open with `npm run dev` on your computer but are not part of the online deploy.

## Structure

- `src/lib/` pure logic: `store.ts` (localStorage-backed external store), `actions.ts` (state transitions),
  `srs.ts` (scheduling), `stats.ts` (selectors), `validate.ts` (sanitising stored data), `pdf.ts` / `parse-entries.ts` / `csv.ts` (import).
- `src/components/` UI (`ui/` primitives, `study/`, `vocab/`, `import/`, `layout/`).
- `src/app/` pages: Dashboard, Learn, Library (+ Import), Flashcards, Review, Sentence practice, Mistake journal, Progress, Settings.

## Limits

- No grammar checking or AI: you compare your sentence with the example and rate it yourself.
- PDF import is heuristic. It reads selectable text and matches English terms with Russian text; scanned PDFs need OCR first. Always review before importing; CSV is the reliable alternative.
