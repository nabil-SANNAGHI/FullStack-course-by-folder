#!/usr/bin/env bash
# file: examples/3.10/probe-chunks.sh
# Usage (repository root): bash examples/3.10/probe-chunks.sh
# Section 3.10.5: why /catalog ships the Zod chunk (a value import in a Client
# Component), the requests of one load, the budget before and after the zod-split
# variant, and `next analyze --output` with `export`. Variant files are copied in with
# explicit cp lines and restored on exit. Every wait is bounded; only the server this
# script started is killed. Port 3486.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants/zod-split
PORT=3486
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
FORM='app/(shop)/catalog/_components/AddToCartForm.tsx'
orig=$(mktemp -d)
cp "$FORM" "$orig/AddToCartForm.tsx"
restore() {
  stop_next
  cp "$orig/AddToCartForm.tsx" "$FORM"
  rm -rf src/shop/state.ts server.log .next "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show "grep -l ZodError .next/static/chunks/*.js | xargs wc -c"
ZOD=$(grep -l ZodError .next/static/chunks/*.js | head -n 1 | xargs basename)
show "grep -n 'schema' '$FORM'"
show "node reqs.mjs http://localhost:$PORT/catalog/tea-01 $ZOD"
show "node reqs.mjs http://localhost:$PORT/cart $ZOD"
show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
stop_next
show "npx next analyze --output --snapshot before >/dev/null 2>&1; echo \"exit code: \$?\""
for r in /catalog /cart; do
  show "npx next analyze export --snapshot before --route $r | node analyze-zod.mjs"
done

show "cp $V/state.ts src/shop/state.ts"
show "cp $V/AddToCartForm.tsx app/\\(shop\\)/catalog/_components/"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show "node reqs.mjs http://localhost:$PORT/catalog/tea-01 $ZOD"
show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
stop_next
show "npx next analyze --output --snapshot after >/dev/null 2>&1; echo \"exit code: \$?\""
show "npx next analyze export --snapshot after --route /catalog | node analyze-zod.mjs"
