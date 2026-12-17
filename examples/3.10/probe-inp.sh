#!/usr/bin/env bash
# file: examples/3.10/probe-inp.sh
# Usage (repository root): bash examples/3.10/probe-inp.sh
# Section 3.10.8: the cost of one click (shipped handler, a 300 ms busy loop, the same
# loop after a yield) with Event Timing and long tasks, unthrottled and CPU x4; then
# the three next/script strategies (placement in the HTML, execution order).
# Variant files are copied in with explicit cp lines and restored on exit. Every wait
# is bounded; only the server this script started is killed. Port 3494.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
PORT=3494
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
orig=$(mktemp -d)
cp src/ui/LiveCatalog.tsx "$orig/LiveCatalog.tsx"
cp app/layout.tsx "$orig/layout.tsx"
restore() {
  stop_next
  cp "$orig/LiveCatalog.tsx" src/ui/LiveCatalog.tsx
  cp "$orig/layout.tsx" app/layout.tsx
  rm -rf public/scripts server.log .next "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
URL="http://localhost:$PORT/catalog"

state() { # state <label>: build, start, measure, stop
  echo "=== $1"
  rm -rf .next
  build_quiet
  start_next "$PORT"
  show "node inp.mjs $URL 5"
  show "node inp.mjs $URL 5 --slow"
  show "node inp.mjs $URL 3 --second"
  stop_next
}

state "shipped handler"
show "cp $V/inp-block/LiveCatalog.tsx src/ui/LiveCatalog.tsx"
state "300 ms busy loop in the handler"
show "cp $V/inp-yield/LiveCatalog.tsx src/ui/LiveCatalog.tsx"
state "the same loop after a yield"
cp "$orig/LiveCatalog.tsx" src/ui/LiveCatalog.tsx
echo "(src/ui/LiveCatalog.tsx is back to the shipped file)"

echo "=== next/script: three strategies in the root layout"
show "mkdir -p public/scripts"
show "cp $V/script-order/public/*.js public/scripts/"
show "cp $V/script-order/layout.tsx app/layout.tsx"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show "curl -s $URL | grep -o '<link rel=\"preload\"[^>]*scripts[^>]*>'"
show "curl -s $URL | grep -o 'self.__next_s[^<]*' | head -3"
show "curl -s $URL | grep -c '<script src=\"/scripts/'"
show "curl -s $URL | grep -o '.\{70\}before.js.\{10\}' | head -3"
show "node order.mjs $URL 5"
stop_next
