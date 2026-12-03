#!/usr/bin/env bash
# Downloads the Supabase Auth (GoTrue) and PostgREST binaries used by the local stack.
# Only needed where Docker / `supabase start` is unavailable.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)/../../.local-stack/bin"
mkdir -p "$DIR"; cd "$DIR"
AUTH_V=v2.180.0; PGRST_V=v12.2.3
[ -x auth ] || { curl -fsSL -o auth.tgz "https://github.com/supabase/auth/releases/download/$AUTH_V/auth-$AUTH_V-x86.tar.gz"; tar -xzf auth.tgz; rm auth.tgz; }
[ -x postgrest ] || { curl -fsSL -o pgrst.txz "https://github.com/PostgREST/postgrest/releases/download/$PGRST_V/postgrest-$PGRST_V-linux-static-x64.tar.xz"; tar -xJf pgrst.txz; rm pgrst.txz; }
echo "Installed into $DIR"
