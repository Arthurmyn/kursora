#!/usr/bin/env bash
# Dumps the Supabase database (schema, plus data of the public and auth schemas) to backups/<date>/.
# Usage: SUPABASE_DB_URL="postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres" ./scripts/backup-db.sh
# The dump contains emails and password hashes: keep it encrypted and never commit it (backups/ is git-ignored).
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL to the database connection string (Project Settings → Database).}"
dir="backups/$(date +%Y-%m-%d)"
mkdir -p "$dir"
npx supabase db dump --db-url "$SUPABASE_DB_URL" -f "$dir/schema.sql"
npx supabase db dump --db-url "$SUPABASE_DB_URL" --data-only --use-copy -s public,auth -f "$dir/data.sql"
chmod 600 "$dir"/*.sql
echo "Saved to $dir"
