#!/usr/bin/env bash
# Drops and recreates the local database, applies bootstrap + auth migrations + app migrations + seed.
set -euo pipefail
source "$(dirname "$0")/env.sh"
"$(dirname "$0")/stop.sh" || true
sudo -u postgres psql -qc "alter user postgres password 'postgres'" >/dev/null
sudo -u postgres psql -qc "drop database if exists $LS_DB with (force)" -c "create database $LS_DB"
psql "$LS_PG_SUPER" -q -v ON_ERROR_STOP=1 -f "$LS_ROOT/dev/local-stack/bootstrap.sql" 2>&1 | grep -v "already been granted" || true
# Auth server runs its own migrations into the auth schema on first boot.
"$(dirname "$0")/start.sh"
for f in "$LS_ROOT"/supabase/migrations/*.sql; do echo "migrate $(basename "$f")"; psql "$LS_PG_SUPER" -q -v ON_ERROR_STOP=1 -f "$f"; done
curl -s -X POST localhost:3001 -o /dev/null || true
psql "$LS_PG_SUPER" -qc "notify pgrst, 'reload schema'"
(cd "$LS_ROOT" && npx tsx scripts/seed.ts)
