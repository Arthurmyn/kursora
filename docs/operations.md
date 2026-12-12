# Operations

How Kursora is run day to day: backups, error reports, analytics, support and incidents.

## Environment variables

| Variable | Where | What |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel, `.env.local` | Accounts and sync. Baked in at build time: redeploy after a change. |
| `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | Vercel, `.env.local` | Telegram reminders. |
| `NEXT_PUBLIC_SENTRY_DSN` | Vercel | Error reports (optional). Without it the Sentry SDK is not loaded. |
| `GROQ_API_KEY`, `TRANSCRIBE_DAILY_LIMIT` | Supabase function secrets | Speech to text; the limit defaults to 30 a day per account. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET`, `APP_URL` | Supabase function secrets | Telegram reminders. |

Secrets never go into the repository. `.env.local` and `supabase/*.generated.sql` are git-ignored.

## Error reports (Sentry)

1. Create a free project at sentry.io (platform: Browser JavaScript). In the project settings turn on **Prevent storing of IP addresses**.
2. Add its DSN as `NEXT_PUBLIC_SENTRY_DSN` in Vercel and redeploy.

`src/instrumentation-client.ts` starts Sentry only when the DSN is set, with no user fields, cookies, headers, bodies or query strings.
Server-side errors of the Edge Functions are in Supabase → Edge Functions → Logs.

## Analytics (Vercel Web Analytics)

Vercel → the project → Analytics → Enable. It counts page views without cookies; query strings and hashes are cut off before sending
(`src/components/site-analytics.tsx`). No consent banner is needed for it; the privacy policy mentions it.

## Uptime

Add a free monitor (for example UptimeRobot or Better Stack) for `https://thekursora.vercel.app/` and for
`https://<project-ref>.supabase.co/auth/v1/health` with your email for alerts. On the free Supabase plan a project is paused after a
week without requests; a monitor hitting the API also keeps it awake.

## Backups

- **Supabase Pro** (25 USD a month) keeps daily backups for 7 days and can add point-in-time recovery. This is the recommended setup
  once students pay: the free plan has no backups you can restore.
- **Own copy** (any plan): `SUPABASE_DB_URL="postgresql://..." ./scripts/backup-db.sh` writes the schema and the data of the `public`
  and `auth` schemas to `backups/<date>/` (git-ignored). The connection string is in Supabase → Project Settings → Database.
  Run it weekly and keep the files encrypted (for example in an encrypted disk image): they contain emails and password hashes.
- Voice recordings in Storage are not in the database dump. Losing them is acceptable (students keep a local copy); if not, copy the
  `recordings` bucket with `supabase storage cp -r --linked ss:///recordings ./backups/<date>/recordings`.
- Restore drill: once a quarter, load a dump into a new Supabase project and sign in with a test account.

## Support and personal data requests

- Answer within 10 working days (the privacy policy promises it).
- **Copy of data:** the student can export JSON in Settings. On request, export their rows from `user_data` in the SQL editor.
- **Deletion:** the student deletes the account in Settings. If they ask you instead: Supabase → Authentication → Users → delete the user,
  then remove the folder `<user id>/` in Storage → recordings.
- **Access questions:** `/app/admin` shows the access end date, devices and the payment note for each account.

## Incident response (data leak or suspected breach)

1. **Contain:** rotate what may be exposed (Supabase → API → reset the service role key and JWT secret; Telegram bot token; Groq key),
   then redeploy the functions and Vercel.
2. **Assess:** what data, whose, since when (Supabase logs, Vercel logs, Sentry).
3. **Notify:** the affected students, and the authorised body for personal data protection within the period the law sets.
4. **Record:** write down what happened, the timeline and the fix, and keep it.

## Before every release

- `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run test:db`.
- If `supabase/schema.sql` changed: run it in the SQL editor (it is idempotent). If a function changed: deploy it.
- `npm audit --omit=dev` shows no vulnerabilities in production dependencies.
