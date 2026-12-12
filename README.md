# Kursora: personal IELTS trainer

A personal IELTS trainer built with Next.js (App Router), TypeScript and Tailwind CSS, with Supabase for accounts and sync.
The landing page is at `/`, pricing at `/pricing`, the privacy policy at `/privacy`, and the platform at `/app`.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production
npm run lint
npm run test:db    # database rules (schema.sql) in a throwaway Postgres container; needs Docker
```

Without the Supabase variables the app runs on this device only and `/app` opens without an account (useful for local work).

## Accounts and access

`/app` opens only for a signed-in account that accepted the current privacy policy, confirmed being 18 or older, has an access
period that has not ended and is within its device limit (1 or 2 browsers). The server decides (`claim_device` in `supabase/schema.sql`)
and row level security applies the same rules to synced data, recordings and reminders. Sign-up is open; a new account sees the plans
and how to pay until an admin turns access on.

- **Payment:** for now by Kaspi transfer. The student sends the receipt; you open **Settings → Admin → Manage accounts** (`/app/admin`)
  and press +1, +3 or +12 months. The same page creates ready-made accounts, switches the device limit and frees devices.
- **Make yourself admin** once, in the Supabase SQL editor:
  `update public.accounts set is_admin = true where user_id = (select id from auth.users where email = 'you@example.com');`
- **Prices and contact details** (Kaspi phone, Telegram, operator name for the privacy policy) live in `src/lib/site.ts`.
  Empty values show as `[brackets]` on the privacy page: fill them before launch.
- **Policy updates:** change the text in `src/app/privacy/page.tsx` and bump `PRIVACY_VERSION`; everyone is asked to accept it again.
- **Delete account:** Settings → Account → Delete account (Edge Function `account`).
- **Test files are closed too:** `src/proxy.ts` runs before files in `public/tests`, `public/materials`, `public/speaking-guides`
  and `public/writing` are served, and asks Supabase (`content_access`) whether the session cookie belongs to an account with access on a
  registered device. A direct link without access gets a 401 page. Data of the Reading and Writing tests bundled in the app's
  JavaScript is not covered by this; it opens only behind the sign-in screen.

Set it up once:

1. Create a Supabase project. SQL Editor → paste `supabase/schema.sql` → Run (safe to run again after every update).
2. Authentication → Providers → Email: keep **Confirm email** on. Authentication → URL Configuration: Site URL `https://thekursora.vercel.app`,
   Redirect URLs `https://thekursora.vercel.app/app` and `https://thekursora.vercel.app/reset-password`.
3. Authentication → Emails → SMTP: set up your own SMTP (for example Resend). Supabase's built-in mailer sends only a few emails an hour.
4. Project Settings → API: copy the Project URL and the `anon` key into `.env.local` (see `.env.example`) as
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and into Vercel → Settings → Environment Variables, then redeploy.
5. Deploy the functions: `supabase functions deploy account`, `supabase functions deploy transcribe`, and `telegram-reminders` (below).

Data is stored in the browser first (`localStorage`, recordings in IndexedDB), so the app keeps working offline, and is synced to the account.
Reviews, test results, sentences and activity are merged by id, so nothing recorded on two devices is lost; for other edits the most recent
one wins. When a different account signs in on a browser, the previous account's local copy is cleared instead of merged.

- **Your own words:** the library starts empty. Add words with **Add today's words** (one entry per line, `term - translation | example`) or import a PDF or CSV. Nothing is added for you.
- JSON export/import, CSV export and a confirmed reset (with an option to erase the cloud copy) are in Settings.

Operations (backups, error reports, analytics, incidents): see [docs/operations.md](docs/operations.md).

## Telegram reminders (spiral repetition)

A newly learned word comes back after 3 h, then 4 h later, then on day-long intervals (see Settings → How review scheduling works).
The bot messages you through the day with the number of words that are due. The "server" is a free Supabase Edge Function triggered by `pg_cron`; nothing else to host.
Needs an account with access (the function reads your synced progress and skips accounts whose access ended).

**Shortcut:** after steps 1 and 2, `TELEGRAM_BOT_TOKEN=... PROJECT_REF=... APP_URL=... ./scripts/setup-telegram.sh` does steps 3 to 5 (it generates the secrets for you) and writes the cron SQL to paste into the editor. The manual steps are below.

1. Telegram → @BotFather → `/newbot`. Save the **token** and the bot **username**.
2. Run `supabase/schema.sql` again in the SQL editor (it adds the `reminders` table; safe to re-run).
3. Install the [Supabase CLI](https://supabase.com/docs/guides/cli), `supabase login`, `supabase link --project-ref YOUR-PROJECT-REF`, then set the secrets
   (pick any long random strings for the two secrets):
   ```bash
   supabase secrets set TELEGRAM_BOT_TOKEN=123:ABC TELEGRAM_WEBHOOK_SECRET=long-random-1 CRON_SECRET=long-random-2 APP_URL=https://your-app.vercel.app
   supabase functions deploy telegram-reminders --no-verify-jwt
   ```
4. Point Telegram at the function:
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -d "url=https://YOUR-PROJECT-REF.supabase.co/functions/v1/telegram-reminders" \
     -d "secret_token=long-random-1"
   ```
5. Run `supabase/reminders-cron.sql` in the SQL editor after replacing the project ref and `CRON_SECRET`.
6. Add `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME=your_bot_name` to `.env.local` and Vercel, redeploy.
7. Settings → Telegram reminders → Connect Telegram → press Start in the chat. Default times are 09:00, 12:30, 16:00, 19:30 and 22:00 in your time zone; change them in Settings. `/stop` in the chat pauses the reminders.

## Listening drills

Sidebar → Tests → **Listening drills**: rounds of 10 questions on spelled names, numbers, phone numbers, prices, dates, times and postcodes.
The browser reads each item aloud (British English voice); choose slow speed and "once, like the exam" replays. Rounds count towards your streak.

## Practice tests

Sidebar → **Tests**: Listening, Reading, Writing, Speaking and Full Mock Test. Each page has a test picker and a history with date, time used, score and band.

- **Reading** has one test scored by Kursora (`src/data/tests/reading-full-1.json`: highlight, notes, contrast, timer, answer review, resumable draft) plus the imported tests below.
- **Listening / Reading / Full Mock**: ~90 third-party HTML tests are run **unchanged** in a sandboxed frame (`/exam/embed`). The frame cannot touch Kursora data. A small injected script reads the score the test shows (`public/kursora-reporter.js`); you confirm it, or type it in, and Kursora saves it with the date and time spent. Each test keeps its author's own password screen.
- **Writing**: five mocks with Task 1 charts and Task 2 prompts, a 60-minute (or per-task) timer, live word count, resumable draft and saved essays. Kursora does not grade writing; you can add your own band estimate. Task 1 handbooks are under Study materials.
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
- `src/app/` pages: Dashboard, Learn, Library (+ Import), Flashcards, Review, Sentence practice, Profile (with Progress), Settings.

## Limits

- No grammar checking or AI: you compare your sentence with the example and rate it yourself.
- PDF import is heuristic. It reads selectable text and matches English terms with Russian text; scanned PDFs need OCR first. Always review before importing; CSV is the reliable alternative.

## Profile

Sidebar → **Profile**: goal (overall and per-section target band, exam date and type), where you are now (average of your last three Listening and Reading test results, or a band you enter by hand, whichever is newer),
a rough **level check** (24 grammar and vocabulary questions) as a starting estimate, a band chart over time, your recent mistakes and your Progress charts. Wrong answers are kept from Kursora-scored Reading tests, listening drills and the level check; third-party tests only report a total. "Drill my weak topics" opens the drills with the topics you miss most.
Writing and Speaking are not scored by Kursora, so enter those bands by hand.


## Weekly plan and warm-up

The Dashboard shows **Plan for this week**: every day has something to do. Listening is always paired with Speaking, and Reading
with Writing (Mon/Wed/Fri/Sun Listening + Speaking, Tue/Thu/Sat Reading + Writing). A task is crossed out only when the work is recorded:
a finished test for Listening, Reading and Writing (a full mock counts for Listening and Reading), a saved recording for Speaking.
It cannot be ticked by hand.

Starting a test first offers a two-minute **warm-up**: a sound check and three quick listening drills before Listening and Full Mock,
five of your own words before Reading and Writing. A test with an unfinished draft resumes directly.

## Speech to text for Speaking

Under each recording on the Speaking page, **Transcribe** turns the audio into text and shows the word count, pace (words per minute),
fillers, long pauses, often repeated words and which of your library words you used. It does not grade you: there is no band estimate.

The audio goes to a Supabase Edge Function (`supabase/functions/transcribe`), which checks the account has access, the device is registered and the daily limit
(`TRANSCRIBE_DAILY_LIMIT`, 30 by default) is not used up, then forwards it to Groq's hosted Whisper (`whisper-large-v3-turbo`, free tier, no card). Nothing runs on your computer.

1. Create a free key at console.groq.com/keys.
2. `GROQ_API_KEY=gsk_... PROJECT_REF=<your ref> ./scripts/setup-transcribe.sh` stores it as a function secret and deploys the function.

Transcripts are kept on the device that made them. The Groq free tier allows roughly 2000 requests a day in total; with many students, move to a paid Groq plan.
