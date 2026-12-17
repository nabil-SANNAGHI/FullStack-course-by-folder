#!/usr/bin/env bash
# file: examples/3.10/probe-hide.sh
# Usage (repository root): bash examples/3.10/probe-hide.sh
# Sections 3.10.3 and 3.10.12: with no click, does LCP arrive when the page is hidden?
# Ten loads with a scripted (fake) hide, ten with a real hide (the tab navigates
# away). The beacon variant reports to the server log, which survives the page.
# Variant files are copied in with explicit cp lines and removed again on exit. Every
# wait is bounded; only a server this script started is killed. Port 3500.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
PORT=3500
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
orig=$(mktemp -d)
cp app/layout.tsx "$orig/layout.tsx"
restore() {
  stop_next
  cp "$orig/layout.tsx" app/layout.tsx
  rm -rf src/perf app/api/vitals server.log .next "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }
echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"

mkdir -p src/perf app/api/vitals
cp $V/beacon/WebVitalsReporter.tsx src/perf/WebVitalsReporter.tsx
cp $V/beacon/route.ts app/api/vitals/route.ts
cp $V/reporter/layout.tsx app/layout.tsx
rm -rf .next
build_quiet
echo "build: passed (beacon variant)"
start_next "$PORT"
for mode in fake away; do
  start=$(($(wc -l < server.log) + 1))
  show "START_LINE=$start node hide.mjs http://localhost:$PORT/catalog 10 $mode"
done
