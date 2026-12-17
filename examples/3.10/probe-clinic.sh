#!/usr/bin/env bash
# file: examples/3.10/probe-clinic.sh
# Usage (repository root): bash examples/3.10/probe-clinic.sh
# Section 3.10.12: four cases in perf-app. (1) the Zod chunk, before and after moving
# the constant; (2) Lighthouse scores, 3 runs per throttling method; (3) the reporter
# with and without a click; (4) clicks in one tick, before and after single-flight.
# Files it swaps are restored on exit; .next is removed; every wait is bounded; only
# servers this script started are killed (by process group). Port 3498.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
C=../clinic
PORT=3498
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
FORM='app/(shop)/catalog/_components/AddToCartForm.tsx'
LIVE=src/ui/LiveCatalog.tsx
LAYOUT=app/layout.tsx
orig=$(mktemp -d)
lhdir=$(mktemp -d)
cp "$FORM" "$orig/AddToCartForm.tsx"
cp "$LIVE" "$orig/LiveCatalog.tsx"
cp "$LAYOUT" "$orig/layout.tsx"
restore() {
  stop_next
  cp "$orig/AddToCartForm.tsx" "$FORM"
  cp "$orig/LiveCatalog.tsx" "$LIVE"
  cp "$orig/layout.tsx" "$LAYOUT"
  rm -rf src/shop/state.ts src/perf server.log .next "$orig" "$lhdir"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }
fresh() { stop_next; rm -rf .next; build_quiet; start_next "$PORT"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
timeout 180 npm install --prefix "$lhdir" lighthouse@13.8.0 --silent >/dev/null 2>&1 \
  || { echo "npm install lighthouse failed" >&2; exit 1; }
echo "lighthouse: $(node -p "require('$lhdir/node_modules/lighthouse/package.json').version")"
export PATH="$lhdir/node_modules/.bin:$PATH"
CAT=http://localhost:$PORT/catalog
P=http://localhost:$PORT/catalog/tea-01

echo "=== 1. the catalog got heavier: Zod in a Client Component's chunk"
fresh
show "grep -l ZodError .next/static/chunks/*.js | xargs wc -c"
show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
echo "=== 4a. two clicks in one tick, before"
show "node clicks.mjs $CAT 1 2 3 | sed 's/, renders.*//'"
stop_next
show "cp $V/zod-split/state.ts src/shop/state.ts"
show "cp $V/zod-split/AddToCartForm.tsx app/\\(shop\\)/catalog/_components/"
show "mkdir -p src/perf"
show "cp $C/singleFlight.ts src/perf/singleFlight.ts"
show "cp $C/LiveCatalog.tsx src/ui/LiveCatalog.tsx"
fresh
echo "=== 1b. after moving the constant"
show "grep -l ZodError .next/static/chunks/*.js | xargs wc -c"
show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
echo "=== 4b. after single-flight"
show "node clicks.mjs $CAT 1 2 3 | sed 's/, renders.*//'"

echo "=== 2. scores: the same page, three runs per method"
lh() {
  local mode=$1 i
  rm -f "$lhdir/s-$mode"-*.json
  for i in 1 2 3; do
    (cd "$lhdir" && timeout 120 npx lighthouse "$P" --only-categories=performance \
      --chrome-flags="--headless=new --no-sandbox" --quiet \
      --throttling-method="$mode" --output=json \
      --output-path="s-$mode-$i.json" >/dev/null 2>&1) \
      || { echo "lighthouse $mode run $i failed" >&2; exit 1; }
  done
  echo "\$ lighthouse $P --throttling-method=$mode (3 runs)"
  (cd "$lhdir" && node "$here/lh-summary.mjs" "s-$mode"-*.json | grep -e '^run' -e '^score')
}
lh simulate
lh devtools

echo "=== 3. the reporter prints no LCP until an input"
show "cp $V/reporter/WebVitalsReporter.tsx src/perf/WebVitalsReporter.tsx"
show "cp $V/reporter/layout.tsx app/layout.tsx"
fresh
show "node reporter.mjs $CAT 5 noclick | grep phase"
show "node reporter.mjs $CAT 5 click | grep phase"
