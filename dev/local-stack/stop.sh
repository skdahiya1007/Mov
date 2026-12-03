#!/usr/bin/env bash
pkill -f "\.local-stack/bin/auth" || true; pkill -f "\.local-stack/bin/postgrest" || true; pkill -f "local-stack/gateway.mjs" || true
