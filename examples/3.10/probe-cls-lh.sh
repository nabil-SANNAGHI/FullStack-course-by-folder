#!/usr/bin/env bash
# file: examples/3.10/probe-cls-lh.sh
# Usage (repository root): bash examples/3.10/probe-cls-lh.sh
# Section 3.10.7: the CLS Lighthouse 13.8.0 (installed into a mktemp -d, never a
# dependency) reports for the product page, 5 runs in each throttling mode, shipped and
# with a fallback that reserves the second line. Playwright's own number for the same
# state is in probe-cls.sh. Variant files are copied in and restored on exit. Every
# wait is bounded; only the server this script started is killed. Port 3490.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
PORT=3490
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
tmp=$(mktemp -d)
orig=$(mktemp -d)
page="app/(shop)/catalog/[sku]/page.tsx"
cp "$page" "$orig/page.tsx"
restore() {
  stop_next
  cp "$orig/page.tsx" "$page"
  rm -rf server.log .next "$tmp" "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
cp ../lh-summary.mjs "$tmp/"
(cd "$tmp" && timeout 180 npm install lighthouse@13.8.0 --silent >/dev/null 2>&1) \
  || { echo "npm install lighthouse failed" >&2; exit 1; }
echo "lighthouse: $(cd "$tmp" && npx lighthouse --version)"

URL="http://localhost:$PORT/catalog/tea-01"

lighthouse_cls() { # lighthouse_cls <runs>: both modes, one line per run
  for mode in simulate devtools; do
    cd "$tmp" || exit 1
    rm -f ./*.json
    for i in $(seq 1 "$1"); do
      extra=()
      [ "$mode" = devtools ] && extra=(--throttling-method=devtools)
      timeout 120 npx lighthouse "$URL" --only-categories=performance \
        --chrome-flags="--headless=new --no-sandbox" --quiet "${extra[@]}" \
        --output=json --output-path="$mode-$i.json" >/dev/null 2>&1 \
        || { echo "lighthouse $mode run $i failed" >&2; exit 1; }
    done
    echo "--- lighthouse $mode, $1 runs"
    node lh-summary.mjs "$mode"-*.json | grep -E '^(method|run|cls)' \
      | sed -E 's/score [0-9.]+ LCP [0-9]+ ms TBT [0-9]+ ms //'
    cd "$here/perf-app" || exit 1
  done
}

rm -rf .next
build_quiet
start_next "$PORT"
echo "=== shipped: one-line fallback"
lighthouse_cls 5
stop_next
show "cp $V/cls-fix/page.tsx 'app/(shop)/catalog/[sku]/page.tsx'"
rm -rf .next
build_quiet
start_next "$PORT"
echo "=== fallback that reserves the second line"
lighthouse_cls 5
