# Shared settings for the local stack (development only — never use these values in production).
export LS_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
export LS_BIN="$LS_ROOT/.local-stack/bin"
export LS_DATA="$LS_ROOT/.local-stack"
export LS_DB=movesedu
export LS_JWT_SECRET="super-secret-jwt-token-with-at-least-32-characters-long"
export LS_PG_SUPER="postgres://postgres:postgres@127.0.0.1:5432/$LS_DB"
