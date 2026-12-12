#!/usr/bin/env bash
# file: examples/3.10/probe-attribution.sh
# Usage (repository root): bash examples/3.10/probe-attribution.sh
# Section 3.10.3: attribution. First the web-vitals attribution build (web-vitals@6.2.3
# from `npm pack`, never installed) injected into the product page, 5 page loads; then
# next.config.ts with experimental.webVitalsAttribution and the reporter printing
# whether each metric carries an `attribution` field.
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
tmp=$(mktemp -d)
(cd "$tmp" && timeout 120 npm pack web-vitals@6.2.3 --silent >/dev/null \
  && tar xzf web-vitals-6.2.3.tgz) || { echo "npm pack failed" >&2; exit 1; }
export ATTR_JS="$tmp/package/dist/web-vitals.attribution.iife.js"
echo "ATTR_JS: web-vitals@6.2.3 dist/web-vitals.attribution.iife.js (npm pack)"
echo '$ grep -n isTrusted package/src/onLCP.ts'
(cd "$tmp" && grep -n isTrusted package/src/onLCP.ts)
show "node attr.mjs http://localhost:$PORT/catalog/tea-01 5"
stop_next
rm -rf "$tmp"

show "mkdir -p src/perf"
show "cp $V/attribution/WebVitalsReporter.tsx src/perf/WebVitalsReporter.tsx"
show "cp $V/reporter/layout.tsx app/layout.tsx"
show "cp $V/attribution/next.config.ts next.config.ts"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show "node reporter.mjs http://localhost:$PORT/catalog 1 click"
