#!/usr/bin/env bash
# file: examples/3.10/probe-beacon.sh
# Usage (repository root): bash examples/3.10/probe-beacon.sh
# Section 3.10.3: the beacon variant posts each metric to a Route Handler (one visit,
# the server log is shown), then a hook called in a Server Component (the build fails).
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

show "mkdir -p src/perf app/api/vitals"
show "cp $V/beacon/WebVitalsReporter.tsx src/perf/WebVitalsReporter.tsx"
show "cp $V/beacon/route.ts app/api/vitals/route.ts"
show "cp $V/reporter/layout.tsx app/layout.tsx"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show "node beacon.mjs http://localhost:$PORT/catalog"
echo '$ grep "^vitals" server.log'
grep "^vitals" server.log
stop_next
rm -rf app/api/vitals src/perf

show "cp $V/server-hook/layout.tsx app/layout.tsx"
rm -rf .next
echo "\$ npm run build 2>&1 | tail -n 15 | fold -s -w 88 | sed 's/ *\$//'"
timeout 600 npm run build 2>&1 | tail -n 15 | fold -s -w 88 | sed 's/ *$//'
