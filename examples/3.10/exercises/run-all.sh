#!/usr/bin/env bash
# file: examples/3.10/exercises/run-all.sh
# Usage (repository root): bash examples/3.10/exercises/run-all.sh
# Section 3.10.13: the output pasted in the book (saved: examples/3.10/exercises-output.txt).
# Builds perf-app three times (starters, solutions, solutions without the hero
# preload), swaps files in and restores them on exit, removes .next. Port 3499;
# every wait is bounded; only servers this script started are killed (by group).
set -u
root="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$root" || exit 1
source examples/3.10/probe-lib.sh
T=examples/3.10/exercises
S=examples/3.10/solutions
V=examples/3.10/variants
APP="$root/examples/3.10/perf-app"
PORT=3499
BASE="http://localhost:$PORT"
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
LAYOUT="$APP/app/(shop)/layout.tsx"
PAGE="$APP/app/(shop)/catalog/[sku]/page.tsx"
FORM="$APP/app/(backoffice)/backoffice/publish/PublishForm.tsx"
SCHEMA="$APP/src/shop/publishSchema.ts"
STATE="$APP/src/shop/publishState.ts"
IMAGE="$APP/src/ui/ProductImage.tsx"
orig=$(mktemp -d)
tmp=$(mktemp -d)
for f in "$LAYOUT" "$PAGE" "$FORM" "$SCHEMA" "$IMAGE"; do cp "$f" "$orig/$(basename "$f")"; done
restore_files() {
  cp "$orig/layout.tsx" "$LAYOUT"
  cp "$orig/page.tsx" "$PAGE"
  cp "$orig/PublishForm.tsx" "$FORM"
  cp "$orig/publishSchema.ts" "$SCHEMA"
  cp "$orig/ProductImage.tsx" "$IMAGE"
  rm -f "$STATE"
}
cleanup() {
  cd "$APP" && stop_next
  restore_files
  rm -rf "$APP/server.log" "$APP/.next" "$orig" "$tmp"
}
trap cleanup EXIT
show() { echo "\$ ${1//"$root"\//}"; eval "$1"; }
fresh() { stop_next; rm -rf .next; build_quiet; start_next "$PORT"; }
put() { cp "$1" "$2"; echo "\$ cp ${1#"$root"/} ${2#"$root"/}"; }
count='grep -E "^ℹ (tests|pass|fail)"'
cd "$APP" || exit 1

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
(cd "$tmp" && timeout 120 npm pack web-vitals@6.2.3 --silent >/dev/null \
  && tar xzf web-vitals-6.2.3.tgz) || { echo "npm pack failed" >&2; exit 1; }
export ATTR_JS="$tmp/package/dist/web-vitals.attribution.iife.js"

echo "=== 1. classify five numbers (no server)"
show "node --test $root/$T/ex-rate/ex-rate.test.mts 2>&1 | $count"
show "SOLUTION=1 node --test $root/$T/ex-rate/ex-rate.test.mts 2>&1 | $count"
show "node $root/$S/ex-rate/ex-rate.mts"

echo "=== 2. the starters (the shipped app plus the starter files)"
put "$root/$T/ex-zod/PublishForm.tsx" "$FORM"
put "$root/$T/ex-zod/publishSchema.ts" "$SCHEMA"
put "$root/$T/ex-prefetch/layout.tsx" "$LAYOUT"
put "$root/$T/ex-cls/page.tsx" "$PAGE"
fresh
echo "--- Zod split"
show "node $root/$T/ex-zod/check-zod.mjs $BASE $APP"
echo "--- /cart budget test"
export BASE APP
show "node --test $root/$T/ex-budget/ex-budget.test.mts 2>&1 | $count"
show "SOLUTION=1 node --test $root/$T/ex-budget/ex-budget.test.mts 2>&1 | $count"
show "node route-bytes.mjs $BASE /cart /catalog"
echo "--- requests of /catalog, prefetch as shipped"
show "node reqs.mjs $BASE/catalog"
echo "--- LCP parts on /catalog/tea-02, throttled: the starter, then the solution script"
show "bash $root/$T/ex-lcp/measure.sh $BASE/catalog/tea-02 3"
show "bash $root/$S/ex-lcp/measure.sh $BASE/catalog/tea-02 3"
echo "--- CLS of /catalog/tea-01, the shipped one-line fallback"
show "node cls-runs.mjs $BASE/catalog/tea-01 10 | sed -n '1,4p'"
stop_next

echo "=== 3. the solutions"
put "$root/$S/ex-zod/publishSchema.ts" "$SCHEMA"
put "$root/$S/ex-zod/publishState.ts" "$STATE"
put "$root/$S/ex-zod/PublishForm.tsx" "$FORM"
put "$root/$S/ex-prefetch/layout.tsx" "$LAYOUT"
put "$root/$S/ex-cls/page.tsx" "$PAGE"
fresh
echo "--- Zod split"
show "node $root/$T/ex-zod/check-zod.mjs $BASE $APP"
echo "--- requests of /catalog, Link prefetch={false} on Cart"
show "node reqs.mjs $BASE/catalog"
echo "--- CLS of /catalog/tea-01, the fallback of the same shape"
show "node cls-runs.mjs $BASE/catalog/tea-01 10"
show "node cls-runs.mjs $BASE/catalog/tea-01 10 --slow"
stop_next

echo "=== 4. LCP parts without the hero preload (starters otherwise)"
restore_files
put "$root/$V/no-preload/ProductImage.tsx" "$IMAGE"
fresh
show "bash $root/$S/ex-lcp/measure.sh $BASE/catalog/tea-02 3"
stop_next
restore_files

echo "=== 5. nothing left behind"
rm -f "$APP/server.log"
show "git -C $root status --short acme-orders examples/3.10/perf-app"
echo "changed files: $(git -C "$root" status --short acme-orders examples/3.10/perf-app | wc -l)"
