#!/usr/bin/env bash
# One-shot setup of the free Telegram reminder "server" (a Supabase Edge Function + pg_cron).
#
#   TELEGRAM_BOT_TOKEN=123:ABC PROJECT_REF=abcdefghijkl APP_URL=https://your-app.vercel.app ./scripts/setup-telegram.sh
#
# Needs the Supabase CLI, already logged in (`supabase login`). The token is read from the environment
# only and never written to a file. The generated SQL contains a random secret, so it is git-ignored.
set -euo pipefail

: "${TELEGRAM_BOT_TOKEN:?Set TELEGRAM_BOT_TOKEN (from @BotFather)}"
: "${PROJECT_REF:?Set PROJECT_REF (the part before .supabase.co)}"
: "${APP_URL:?Set APP_URL (your deployed app, https://...)}"
if command -v supabase >/dev/null; then SB=(supabase); else command -v npx >/dev/null || { echo "Install Node.js (npx) or the Supabase CLI first" >&2; exit 1; }; SB=(npx --yes supabase); fi
command -v openssl >/dev/null || { echo "openssl is required" >&2; exit 1; }

cd "$(dirname "$0")/.."
WEBHOOK_SECRET="$(openssl rand -hex 24)"
CRON_SECRET="$(openssl rand -hex 24)"
FN_URL="https://${PROJECT_REF}.supabase.co/functions/v1/telegram-reminders"

echo "1/4 Setting function secrets"
"${SB[@]}" secrets set --project-ref "$PROJECT_REF" \
  TELEGRAM_BOT_TOKEN="$TELEGRAM_BOT_TOKEN" TELEGRAM_WEBHOOK_SECRET="$WEBHOOK_SECRET" CRON_SECRET="$CRON_SECRET" APP_URL="$APP_URL"

echo "2/4 Deploying the function"
"${SB[@]}" functions deploy telegram-reminders --no-verify-jwt --project-ref "$PROJECT_REF"

echo "3/4 Pointing Telegram at the function"
curl -fsS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=${FN_URL}" --data-urlencode "secret_token=${WEBHOOK_SECRET}"
echo

echo "4/4 Writing the cron SQL"
OUT="supabase/reminders-cron.generated.sql"
sed -e "s|YOUR-PROJECT-REF|${PROJECT_REF}|g" -e "s|YOUR-CRON-SECRET|${CRON_SECRET}|g" supabase/reminders-cron.sql > "$OUT"
echo "Done. Last step: open the Supabase SQL editor, paste the contents of $OUT and run it."
echo "Then add NEXT_PUBLIC_TELEGRAM_BOT_USERNAME to .env.local / Vercel and connect the bot in Settings."
