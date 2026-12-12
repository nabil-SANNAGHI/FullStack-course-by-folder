#!/usr/bin/env bash
# file: examples/3.10/probe-preload.sh
# Usage (repository root): bash examples/3.10/probe-preload.sh
# Section 3.10.4: the same Lighthouse 13.8.0 runs (installed into a mktemp -d) on the
# shipped product page and on a variant whose hero is not preloaded, 5 runs per mode
# and state. Only the median and the range are printed. Every wait is bounded; only the
# server this script started is killed. Port 3484.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
PORT=3484
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
tmp=$(mktemp -d)
orig=$(mktemp -d)
cp src/ui/ProductImage.tsx "$orig/ProductImage.tsx"
restore() {
  stop_next
  cp "$orig/ProductImage.tsx" src/ui/ProductImage.tsx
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
measure() { # measure <state>: 5 runs per mode, brief summary
  for mode in simulate devtools; do
    cd "$tmp" || exit 1
    rm -f ./*.json
    for i in 1 2 3 4 5; do
      extra=()
      [ "$mode" = devtools ] && extra=(--throttling-method=devtools)
      timeout 120 npx lighthouse "$URL" --only-categories=performance \
        --chrome-flags="--headless=new --no-sandbox" --quiet "${extra[@]}" \
        --output=json --output-path="$mode-$i.json" >/dev/null 2>&1 \
        || { echo "lighthouse $mode run $i failed" >&2; exit 1; }
    done
    echo "--- $1, $mode"
    node lh-summary.mjs "$mode"-*.json --brief
    cd "$here/perf-app" || exit 1
  done
}

rm -rf .next
build_quiet
start_next "$PORT"
echo "html with preload link: $(curl -s "$URL" | grep -c 'rel="preload" as="image"')"
measure "shipped (preload)"
stop_next

show "cp ../variants/no-preload/ProductImage.tsx src/ui/ProductImage.tsx"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
echo "html with preload link: $(curl -s "$URL" | grep -c 'rel="preload" as="image"')"
measure "no preload"
