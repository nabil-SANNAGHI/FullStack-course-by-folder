#!/usr/bin/env bash
# file: examples/3.10/probe-reporter.sh
# Usage (repository root): bash examples/3.10/probe-reporter.sh
# Section 3.10.3: the reporter in the root layout. Cost in script bytes against the
# baseline, then which metric arrives when (10 page loads with a click, 10 without).
# Variant files are copied in with explicit cp lines and removed again on exit. Every
# wait is bounded; only a server this script started is killed. Port 3482.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
PORT=3482
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
orig=$(mktemp -d)
cp app/layout.tsx "$orig/layout.tsx"
cp next.config.ts "$orig/next.config.ts"
restore() {
  stop_next
  cp "$orig/layout.tsx" app/layout.tsx
  cp "$orig/next.config.ts" next.config.ts
  rm -rf src/perf app/api/vitals server.log .next "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"

rm -rf .next
build_quiet
start_next "$PORT"
show "node route-bytes.mjs http://localhost:$PORT /cart /catalog/tea-01"
stop_next

show "mkdir -p src/perf"
show "cp $V/reporter/WebVitalsReporter.tsx src/perf/WebVitalsReporter.tsx"
show "cp $V/reporter/layout.tsx app/layout.tsx"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show "node route-bytes.mjs http://localhost:$PORT /cart /catalog/tea-01"
show "node reporter.mjs http://localhost:$PORT/catalog 10 click"
show "node reporter.mjs http://localhost:$PORT/catalog 10 noclick"
