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

## Data and cloud backup

Everything is stored in this browser first (`localStorage`, voice recordings in IndexedDB), so the app works offline.
Optionally, **Settings → Cloud backup** signs you in and keeps your vocabulary, progress, sentences, test results,
settings and voice recordings in a free [Supabase](https://supabase.com) project, so they are the same on every device.

Set it up once (about 5 minutes):

1. Create a free Supabase project.
2. SQL Editor → paste `supabase/schema.sql` → Run. This creates the tables, a private `recordings` bucket and row level security rules, so each account only sees its own rows.
3. Authentication → Providers → Email: turn **off** "Confirm email" (simplest for a personal app).
4. Project Settings → API: copy the Project URL and the `anon` public key into `.env.local` (see `.env.example`):
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. On Vercel add the same two variables under Settings → Environment Variables and **redeploy** (they are baked in at build time).
5. Open Settings → Cloud backup, create an account, and sign in on each device.

How sync works: each data slice is uploaded a few seconds after it changes and fetched when you come back to the app.
Reviews, test results, sentences and activity are merged by id, so nothing recorded on two devices is lost; for other edits the
most recent one wins. A deletion made on one device can reappear after a merge. Without the two variables the app runs exactly as before.

Without cloud backup, nothing syncs between devices and clearing site data erases everything, so export a JSON backup regularly (Settings).

- **Study plan:** `IELTS_B2_C1_Vocabulary_1500_Enriched.csv` (1500 entries) is split into 30 days of 50 by `python3 scripts/build-plan.py`.
  The CSV is a damaged export, so the script repairs it first. About 300 entries are main terms; the rest are collocation patterns built around them, with literal Russian translations. "Main terms only" filters them in Learn and Library.
  Words load once on first launch; for a browser that had an older plan, untouched older words are replaced and anything you studied or favourited is kept.
- A small hand-written sample set (`origin: "sample"`) can still be added from Settings.
- JSON export/import, CSV export and a confirmed reset (with an option to erase the cloud copy) are in Settings.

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
