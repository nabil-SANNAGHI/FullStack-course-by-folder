#!/usr/bin/env bash
# file: examples/3.10/probe-lab-b.sh
# Usage (repository root): bash examples/3.10/probe-lab-b.sh
# Section 3.10.11: the two reductions and the LCP flow on the real acme-orders/web-next.
# Part 1: the lab's files against their "before" copies (variants/lab-b-before): chunk
# bytes, where Zod sits, clicks and renders (an instrumented build), 12 + 12 CLS loads of
# the product page, 5 Lighthouse runs of /catalog. Part 2: four states of the product
# page with the same tools: b (the lab's state), c (no preload), d (no Cache
# Components), e (b again, the noise control). Lighthouse 13.8.0 goes into mktemp -d.
# Every file the script swaps is restored on exit; .next is removed; every wait is
# bounded; only servers this script started are killed (by process group). Port 3497.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/../../acme-orders/web-next" || exit 1
PORT=3497
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
V=../../examples/3.10/variants
D=../../examples/3.10/perf-app
LIVE=src/ui/LiveCatalog.tsx
SCHEMA=src/shop/schema.ts
STATE=src/shop/state.ts
FORM='app/(shop)/catalog/_components/AddToCartForm.tsx'
PAGE='app/(shop)/catalog/[sku]/page.tsx'
IMG=src/ui/ProductImage.tsx
CFG=next.config.ts
CAT=src/shop/getCatalog.ts
keep=$(mktemp -d)
lhdir=$(mktemp -d)
for f in "$LIVE" "$SCHEMA" "$STATE" "$FORM" "$PAGE" "$IMG" "$CFG" "$CAT"; do
  mkdir -p "$keep/$(dirname "$f")"
  cp "$f" "$keep/$f"
done
restore() {
  stop_next
  for f in "$LIVE" "$SCHEMA" "$STATE" "$FORM" "$PAGE" "$IMG" "$CFG" "$CAT"; do
    cp "$keep/$f" "$f"
  done
  rm -rf server.log .next "$keep" "$lhdir"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }
fresh() { stop_next; rm -rf .next; build_quiet; start_next "$PORT"; }
before() {
  cp "$V/lab-b-before/LiveCatalog.tsx" "$LIVE"
  cp "$V/lab-b-before/schema.ts" "$SCHEMA"
  cp "$V/lab-b-before/AddToCartForm.tsx" "$FORM"
  cp "$V/lab-b-before/page.tsx" "$PAGE"
  rm -f "$STATE"
}
after() {
  for f in "$LIVE" "$SCHEMA" "$STATE" "$FORM" "$PAGE" "$IMG" "$CFG" "$CAT"; do
    cp "$keep/$f" "$f"
  done
}
# Adds a render counter after the first useState line of LiveCatalog.
instrument() {
  sed -i '0,/const \[products, setProducts\]/s//const w = globalThis as unknown as Record<string, number>;\n  w.__renders = (w.__renders ?? 0) + 1;\n  const [products, setProducts]/' "$LIVE"
}
# lh <url> <method> <runs> <tag> [summary flags]: runs and summarizes Lighthouse.
lh() {
  local url=$1 mode=$2 n=$3 tag=$4 i
  shift 4
  rm -f "$lhdir/$tag-$mode"-*.json
  for i in $(seq 1 "$n"); do
    (cd "$lhdir" && timeout 120 npx lighthouse "$url" --only-categories=performance \
      --chrome-flags="--headless=new --no-sandbox" --quiet \
      --throttling-method="$mode" --output=json \
      --output-path="$tag-$mode-$i.json" >/dev/null 2>&1) \
      || { echo "lighthouse $mode run $i failed" >&2; exit 1; }
  done
  echo "\$ lighthouse $url --throttling-method=$mode ($n runs)"
  (cd "$lhdir" && node "$here/lh-summary.mjs" "$tag-$mode"-*.json "$@")
}

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
echo "next: $(node -p "require('next/package.json').version")"
timeout 180 npm install --prefix "$lhdir" lighthouse@13.8.0 --silent >/dev/null 2>&1 \
  || { echo "npm install lighthouse failed" >&2; exit 1; }
echo "lighthouse: $(node -p "require('$lhdir/node_modules/lighthouse/package.json').version")"
export PATH="$lhdir/node_modules/.bin:$PATH"
CAT_URL=http://localhost:$PORT/catalog
P=http://localhost:$PORT/catalog/tea-01
chunks() {
  echo '$ find .next/static/chunks -type f | wc -l'
  find .next/static/chunks -type f | wc -l
  echo '$ find .next/static/chunks -type f -exec cat {} + | wc -c'
  find .next/static/chunks -type f -exec cat {} + | wc -c
  echo '$ grep -l ZodError .next/static/chunks/*.js | xargs wc -c'
  grep -l ZodError .next/static/chunks/*.js | xargs wc -c | sed 's#.next/static/chunks/##'
}
routes() {
  show 'node $D/route-bytes.mjs http://localhost:'"$PORT"' / /cart /catalog/tea-01 /catalog'
}

echo "=== 1a. before: schema.ts holds the constant, refresh calls fetch itself"
before
fresh
routes
chunks
show 'node $D/cls-runs.mjs $P 12'
show 'node $D/cls-runs.mjs $P 12 --slow'
lh "$CAT_URL" devtools 5 cat-before --weight
echo "=== 1b. before, with a render counter"
instrument
fresh
show 'node $D/clicks.mjs $CAT_URL 1 2 3'

echo "=== 2a. after: state.ts, singleFlight, the fallback reserves the second line"
after
fresh
routes
chunks
show 'node $D/cls-runs.mjs $P 12'
show 'node $D/cls-runs.mjs $P 12 --slow'
lh "$CAT_URL" devtools 5 cat-after --weight
echo "=== 2b. after, with a render counter"
instrument
fresh
show 'node $D/clicks.mjs $CAT_URL 1 2 3'
after

flow() {
  echo "=== state $1"
  fresh
  show 'curl -s $P | grep -o "<link rel=\"preload\" as=\"image\"" | wc -l'
  show 'curl -s -o /dev/null -w "%{time_starttransfer} %{time_total}\n" $P'
  show 'node $D/vitals.mjs $P 5 --slow'
  show 'node $D/vitals.mjs $P 5'
  lh "$P" devtools 3 "flow-$1" --brief
  lh "$P" simulate 3 "flow-$1" --brief
}
echo "=== 3. the LCP flow on the product page"
flow b
cp "$V/no-preload/ProductImage.tsx" "$IMG"
flow c
after
cp "$V/dynamic/next.config.ts" "$CFG"
cp "$V/dynamic/getCatalog.ts" "$CAT"
cp "$V/dynamic/page.tsx" "$PAGE"
flow d
after
flow e
