#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm --prefix frontend ci --no-audit --no-fund
npm --prefix frontend run build
printf '\nReady. Run: .venv/bin/python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000\n'
