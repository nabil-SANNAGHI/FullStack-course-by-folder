#!/usr/bin/env bash
# file: examples/3.10/probe-vitals.sh
# Usage (repository root): bash examples/3.10/probe-vitals.sh
# Section 3.10.2: the product page in headless Chrome, 5 runs unthrottled and 5 runs
# with the CDP throttle, rated with rate.mts. Builds first; every wait is bounded; only
# the server this script started is killed. Needs Chrome and Playwright (see below).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
PORT=3481
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
trap 'stop_next; rm -rf server.log .next' EXIT

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
rm -rf .next
build_quiet
start_next "$PORT"
show() { echo "\$ $1"; eval "$1"; }
show "node vitals.mjs http://localhost:$PORT/catalog/tea-01 5"
show "node vitals.mjs http://localhost:$PORT/catalog/tea-01 5 --slow"
