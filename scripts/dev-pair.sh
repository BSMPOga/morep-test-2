#!/usr/bin/env bash
# Start a local API + Vite pair on given ports, for screenshots and manual checks.
# usage: scripts/dev-pair.sh <apiPort> <webPort>   (stop: kill the printed pids)
# Needs Postgres and Redis running and the backend built in $MOREP_API_ROOT (default ../morep-source/morep-be).
set -euo pipefail
API_PORT=${1:?api port}; WEB_PORT=${2:?web port}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
API_ROOT=${MOREP_API_ROOT:-$ROOT/../morep-source/morep-be}
LOG=${TMPDIR:-/tmp}/morep-dev-$WEB_PORT
mkdir -p "$LOG"
(cd "$API_ROOT" && PORT=$API_PORT CORS_ORIGINS=http://localhost:$WEB_PORT MAIL_TRANSPORT=memory nohup node dist/main.js >"$LOG/api.log" 2>&1 & echo "api pid $!")
(cd "$ROOT" && VITE_API_BASE_URL=http://localhost:$API_PORT nohup npx vite --port "$WEB_PORT" --strictPort >"$LOG/web.log" 2>&1 & echo "web pid $!")
for _ in $(seq 1 30); do curl -sf "http://localhost:$API_PORT/health" >/dev/null && curl -sf "http://localhost:$WEB_PORT" >/dev/null && { echo "ready: http://localhost:$WEB_PORT (API $API_PORT), logs in $LOG"; exit 0; }; sleep 1; done
echo "not ready; see $LOG" >&2; exit 1
