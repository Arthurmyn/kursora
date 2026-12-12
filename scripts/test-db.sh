#!/usr/bin/env bash
# Runs supabase/tests against a throwaway Postgres 16 container: applies schema.sql twice (it must be
# idempotent), then the scenario tests. Needs Docker. Removes the container afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME=kursora-db-test
docker rm -f "$NAME" >/dev/null 2>&1 || true
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$NAME" -e POSTGRES_PASSWORD=test postgres:16 >/dev/null
until docker exec "$NAME" pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
sleep 2
psql_file() { docker exec -i "$NAME" psql -U postgres -q -v ON_ERROR_STOP=1 "$@"; }
psql_file < supabase/tests/supabase-stub.sql
# A user who existed before the access tables: the schema must backfill an account row for them.
docker exec "$NAME" psql -U postgres -q -c "insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'old@x.kz')"
psql_file < supabase/schema.sql 2>&1 | grep -v NOTICE || true
psql_file < supabase/schema.sql 2>&1 | grep -v NOTICE || true
out=$(docker exec -i "$NAME" psql -U postgres < supabase/tests/access.test.sql 2>&1)
echo "$out" | grep -E "ok  |FAIL|ERROR|PASSED" | sed -E 's/^psql:[^ ]+ //'
echo "$out" | grep -q "ALL TESTS PASSED"
