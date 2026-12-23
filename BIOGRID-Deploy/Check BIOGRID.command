#!/bin/zsh
# Runs locally on a Mac with Chrome and the Playwright library installed.
set -eu
cd "$(dirname "$0")"
if ! node -e 'require("playwright")' 2>/dev/null; then
  echo 'Node.js dan Playwright belum tersedia. Pemeriksaan peramban belum berjalan.'
  exit 1
fi
exec python3 -B tests/run_browser.py
