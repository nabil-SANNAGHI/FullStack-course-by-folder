#!/usr/bin/env bash
# file: examples/3.10/probe-lcp.sh
# Usage (repository root): bash examples/3.10/probe-lcp.sh
# Section 3.10.6: the LCP element per route, the four LCP parts, and the product page
# in four states (shipped preload, no preload, fetchPriority, no static shell): HTML
# facts, Playwright LCP under the CDP throttle, Lighthouse 13.8.0 (installed into a
# mktemp -d) in both throttling modes. Variant files are copied in with explicit cp
# lines and restored on exit. Every wait is bounded; only the server this script
# started is killed. Port 3487.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
PORT=3487
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
tmp=$(mktemp -d)
orig=$(mktemp -d)
page="app/(shop)/catalog/[sku]/page.tsx"
cp src/ui/ProductImage.tsx "$orig/ProductImage.tsx"
cp next.config.ts "$orig/next.config.ts"
cp src/shop/getCatalog.ts "$orig/getCatalog.ts"
cp "$page" "$orig/page.tsx"
restore() {
  stop_next
  cp "$orig/ProductImage.tsx" src/ui/ProductImage.tsx
  cp "$orig/next.config.ts" next.config.ts
  cp "$orig/getCatalog.ts" src/shop/getCatalog.ts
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
(cd "$tmp" && timeout 120 npm pack web-vitals@6.2.3 --silent >/dev/null \
  && tar xzf web-vitals-6.2.3.tgz) || { echo "npm pack failed" >&2; exit 1; }
export ATTR_JS="$tmp/package/dist/web-vitals.attribution.iife.js"
echo "ATTR_JS: web-vitals@6.2.3 dist/web-vitals.attribution.iife.js (npm pack)"

URL="http://localhost:$PORT/catalog/tea-01"

lighthouse_runs() { # lighthouse_runs <runs>: both throttling modes, brief summary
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
    node lh-summary.mjs "$mode"-*.json --brief | grep -E '^(method|lcp)'
    cd "$here/perf-app" || exit 1
  done
}

state() { # state <label>: the product page, as built now
  echo "=== $1"
  echo "preload links in html: $(curl -s "$URL" | grep -o '<link rel="preload" as="image"' | wc -l)"
  echo "img tag: $(curl -s "$URL" | grep -o '<img[^>]*>' | sed 's/ srcSet="[^"]*"//; s/ src="[^"]*"//; s/ style="[^"]*"//; s/ alt="[^"]*"//; s/ sizes="[^"]*"//; s/ data-nimg="[^"]*"//')"
  show "node lcp-parts.mjs $URL 3 --slow"
  show "node vitals.mjs $URL 5 --slow | tail -1"
  lighthouse_runs 3
}

rm -rf .next
build_quiet
start_next "$PORT"
echo "=== element per route (3 throttled runs each, first run and summary)"
for route in / /catalog /catalog/tea-01; do
  show "node vitals.mjs http://localhost:$PORT$route 3 --slow | sed -n '1p;\$p'"
done
state "shipped: preload"
stop_next

show "cp $V/no-preload/ProductImage.tsx src/ui/ProductImage.tsx"
rm -rf .next
build_quiet
start_next "$PORT"
state "no preload"
stop_next

show "cp $V/fetch-priority/ProductImage.tsx src/ui/ProductImage.tsx"
rm -rf .next
build_quiet
start_next "$PORT"
state "fetchPriority, no preload prop"
stop_next

echo "(src/ui/ProductImage.tsx is back to the shipped file)"
cp "$orig/ProductImage.tsx" src/ui/ProductImage.tsx
show "cp $V/dynamic/next.config.ts next.config.ts"
show "cp $V/dynamic/getCatalog.ts src/shop/getCatalog.ts"
show "cp $V/dynamic/page.tsx 'app/(shop)/catalog/[sku]/page.tsx'"
rm -rf .next
echo "\$ npm run build | grep -E '/catalog/\\[sku\\]'"
out=$(mktemp)
timeout 600 npm run build >"$out" 2>&1 || { sed 's/\x1b\[[0-9;]*m//g' "$out" | tail -30 >&2; exit 1; }
sed 's/\x1b\[[0-9;]*m//g' "$out" | grep -E '/catalog/\[sku\]'
start_next "$PORT"
show "curl -so /dev/null -w '%{time_starttransfer}\n' $URL"
state "no static shell (dynamic)"
