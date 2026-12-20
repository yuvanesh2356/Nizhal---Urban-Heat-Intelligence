#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
PYTHON="${PYTHON_BIN:-.venv/bin/python}"
if [ ! -x "$PYTHON" ]; then
  echo "Python environment missing. Run bash scripts/setup.sh first, or set PYTHON_BIN." >&2
  exit 1
fi
"$PYTHON" -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 &
API_PID=$!
trap 'kill "$API_PID" 2>/dev/null || true' EXIT INT TERM
if [ "$#" -gt 0 ]; then
  npm --prefix frontend run dev -- "$@"
else
  npm --prefix frontend run dev -- --port "${PORT:-5173}"
fi
