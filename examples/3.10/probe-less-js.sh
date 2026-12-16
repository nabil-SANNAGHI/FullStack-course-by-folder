#!/usr/bin/env bash
# file: examples/3.10/probe-less-js.sh
# Usage (repository root): bash examples/3.10/probe-less-js.sh
# Section 3.10.9: shipping less JavaScript. (1) the Zod chunk before and after the
# one-line fix; (2) a 150 KB module imported statically and through next/dynamic;
# (3) next/dynamic in a Server Component; (4) ssr: false in a Server Component;
# (5) prefetch: the product page with the header link to /catalog prefetched and with
# prefetch={false}. Variant files are copied in with explicit cp lines and removed on
# exit. Every wait is bounded; only servers this script started are killed. Port 3495.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
L=$V/less-js
PORT=3495
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
FORM='app/(shop)/catalog/_components/AddToCartForm.tsx'
LAYOUT='app/(shop)/layout.tsx'
LAB='app/(shop)/lab'
orig=$(mktemp -d)
cp "$FORM" "$orig/AddToCartForm.tsx"
cp "$LAYOUT" "$orig/layout.tsx"
restore() {
  stop_next
  cp "$orig/AddToCartForm.tsx" "$FORM"
  cp "$orig/layout.tsx" "$LAYOUT"
  rm -rf src/shop/state.ts src/lab "$LAB" server.log .next "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }
fresh() { rm -rf .next; build_quiet; start_next "$PORT"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"

echo "=== 1. the Zod chunk, before and after the one-line fix"
fresh
show "grep -l ZodError .next/static/chunks/*.js | xargs wc -c"
show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
stop_next
show "cp $V/zod-split/state.ts src/shop/state.ts"
show "cp $V/zod-split/AddToCartForm.tsx app/\\(shop\\)/catalog/_components/"
fresh
show "grep -l ZodError .next/static/chunks/*.js | xargs wc -c"
show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
stop_next
cp "$orig/AddToCartForm.tsx" "$FORM"
rm -f src/shop/state.ts

show "node $L/make-data.mjs src/lab/heavyData.ts"
show "mkdir -p '$LAB'"
show "cp $L/HeavyList.tsx $L/page.tsx '$LAB'/"

lab() { # lab <label> <variant folder>
  echo "=== $1"
  rm -f "$LAB"/Panel.tsx
  show "cp $L/$2/Panel.tsx '$LAB'/Panel.tsx"
  fresh
  CH=$(grep -l w4242- .next/static/chunks/*.js | head -n 1 | xargs basename)
  show "grep -l w4242- .next/static/chunks/*.js | xargs wc -c"
  show "node lazy.mjs http://localhost:$PORT/lab $CH"
  stop_next
}
lab "2. static import in a Client Component" static
lab "2. next/dynamic in a Client Component" dynamic

echo "=== 3. next/dynamic in a Server Component"
rm -f "$LAB"/Panel.tsx
show "cp $L/static/Panel.tsx '$LAB'/Panel.tsx"
show "cp $L/server-dynamic/page.tsx '$LAB'/page.tsx"
fresh
CH=$(grep -l w4242- .next/static/chunks/*.js | head -n 1 | xargs basename)
show "node lazy.mjs http://localhost:$PORT/lab $CH"
stop_next

echo "=== 4. ssr: false in a Server Component"
rm -f "$LAB"/Panel.tsx
show "cp $L/ssr-false-server/page.tsx '$LAB'/page.tsx"
rm -rf .next
out=$(mktemp)
timeout 600 npm run build >"$out" 2>&1
echo "build exit code: $?"
sed 's/\x1b\[[0-9;]*m//g' "$out" | grep -i -B1 -A3 "ssr: false\|Error" | head -12 | fold -s -w 85
rm -f "$out"

echo "=== 5. prefetch of the header link to /catalog (product page, Zod chunk)"
rm -rf "$LAB" src/lab
fresh
ZOD=$(grep -l ZodError .next/static/chunks/*.js | head -n 1 | xargs basename)
show "node reqs.mjs http://localhost:$PORT/catalog/tea-01 $ZOD"
show "node reqs.mjs http://localhost:$PORT/catalog/tea-01 $ZOD"
stop_next
show "cp $L/no-prefetch/layout.tsx '$LAYOUT'"
fresh
show "node reqs.mjs http://localhost:$PORT/catalog/tea-01 $ZOD"
show "node reqs.mjs http://localhost:$PORT/catalog/tea-01 $ZOD"
stop_next
