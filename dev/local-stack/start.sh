#!/usr/bin/env bash
# Starts Postgres, Supabase Auth (:9999), PostgREST (:3001) and the gateway (:54321) in the background.
set -euo pipefail
source "$(dirname "$0")/env.sh"
mkdir -p "$LS_DATA/logs" "$LS_DATA/storage"
sudo service postgresql start >/dev/null
wait_port(){ for i in $(seq 1 60); do (echo > /dev/tcp/127.0.0.1/$1) 2>/dev/null && return 0; sleep 0.5; done; echo "port $1 did not open"; tail -20 "$LS_DATA/logs/$2.log"; exit 1; }
if ! (echo > /dev/tcp/127.0.0.1/9999) 2>/dev/null; then
  GOTRUE_API_HOST=127.0.0.1 PORT=9999 API_EXTERNAL_URL=http://localhost:54321/auth/v1 \
  GOTRUE_DB_DRIVER=postgres GOTRUE_DB_NAMESPACE=auth \
  DATABASE_URL="postgres://supabase_auth_admin:postgres@127.0.0.1:5432/$LS_DB?sslmode=disable" \
  GOTRUE_SITE_URL=http://localhost:3000 GOTRUE_URI_ALLOW_LIST="http://localhost:3000/**" \
  GOTRUE_JWT_SECRET="$LS_JWT_SECRET" GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated \
  GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated GOTRUE_JWT_ADMIN_ROLES=service_role \
  GOTRUE_DISABLE_SIGNUP=false GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_MAILER_AUTOCONFIRM=true \
  GOTRUE_RATE_LIMIT_EMAIL_SENT=1000 GOTRUE_LOG_LEVEL=warn \
  nohup "$LS_BIN/auth" > "$LS_DATA/logs/auth.log" 2>&1 &
  wait_port 9999 auth
fi
if ! (echo > /dev/tcp/127.0.0.1/3001) 2>/dev/null; then
  PGRST_DB_URI="postgres://authenticator:postgres@127.0.0.1:5432/$LS_DB" PGRST_DB_SCHEMAS=public \
  PGRST_DB_ANON_ROLE=anon PGRST_JWT_SECRET="$LS_JWT_SECRET" PGRST_SERVER_PORT=3001 PGRST_DB_CHANNEL_ENABLED=true \
  nohup "$LS_BIN/postgrest" > "$LS_DATA/logs/postgrest.log" 2>&1 &
  wait_port 3001 postgrest
fi
if ! (echo > /dev/tcp/127.0.0.1/54321) 2>/dev/null; then
  nohup node "$LS_ROOT/dev/local-stack/gateway.mjs" > "$LS_DATA/logs/gateway.log" 2>&1 &
  wait_port 54321 gateway
fi
echo "Local stack up: gateway http://localhost:54321"
