#!/usr/bin/env bash
# Sets up speech-to-text for Speaking recordings (Groq Whisper through a Supabase Edge Function).
#
#   GROQ_API_KEY=gsk_... PROJECT_REF=abcdefghijklmnop ./scripts/setup-transcribe.sh
#
# Get a free key at https://console.groq.com/keys (no card). The key is read from the environment and
# stored only as a secret of the function; it is never written to a file.
set -euo pipefail

: "${GROQ_API_KEY:?Set GROQ_API_KEY (from console.groq.com/keys)}"
: "${PROJECT_REF:?Set PROJECT_REF (the part before .supabase.co)}"
if command -v supabase >/dev/null; then SB=(supabase); else command -v npx >/dev/null || { echo "Install Node.js (npx) or the Supabase CLI first" >&2; exit 1; }; SB=(npx --yes supabase); fi

cd "$(dirname "$0")/.."
echo "1/2 Saving the key as a function secret"
"${SB[@]}" secrets set --project-ref "$PROJECT_REF" GROQ_API_KEY="$GROQ_API_KEY"
echo "2/2 Deploying the function"
"${SB[@]}" functions deploy transcribe --project-ref "$PROJECT_REF"
echo "Done. Open Speaking, press Transcribe under a recording (you need to be signed in under Cloud backup)."
