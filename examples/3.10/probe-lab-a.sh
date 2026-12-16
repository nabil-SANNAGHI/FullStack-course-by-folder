#!/usr/bin/env bash
# file: examples/3.10/probe-lab-a.sh
# Usage (repository root): bash examples/3.10/probe-lab-a.sh
# Section 3.10.10: the baseline of the real acme-orders/web-next. Script bytes per route
# without and with the reporter, the first HTML, 5 Playwright loads of the product page
# unthrottled and throttled, 3 Lighthouse runs each way, and the reporter's console
# lines. Lighthouse 13.8.0 goes into mktemp -d, never into the project. The layout is
# restored on exit; .next is removed. Every wait is bounded; only the server this script
# started is killed (by process group). Port 3496.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/../../acme-orders/web-next" || exit 1
PORT=3496
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
tmp=$(mktemp -d)
cp app/layout.tsx "$tmp/layout.tsx"
restore() {
  stop_next
  cp "$tmp/layout.tsx" app/layout.tsx
  rm -rf server.log .next "$tmp"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }
D=../../examples/3.10/perf-app

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
echo "next: $(node -p "require('next/package.json').version")"
echo "\$ D=$D"
P=http://localhost:$PORT/catalog/tea-01
echo "\$ P=$P"

echo "# state a0: the layout without the reporter"
grep -v WebVitalsReporter "$tmp/layout.tsx" >app/layout.tsx
rm -rf .next
build_quiet
start_next "$PORT"
show 'node $D/route-bytes.mjs http://localhost:'"$PORT"' / /cart /catalog/tea-01 /catalog'
stop_next

echo "# state a: the layout as the lab left it"
cp "$tmp/layout.tsx" app/layout.tsx
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show 'node $D/route-bytes.mjs http://localhost:'"$PORT"' / /cart /catalog/tea-01 /catalog'
show 'find .next/static/chunks -type f | wc -l'
show 'find .next/static/chunks -type f -exec cat {} + | wc -c'
show 'curl -s -o /dev/null -w "%{http_code} %{time_starttransfer} %{time_total}\n" $P'
show 'curl -s -D - -o /dev/null $P | grep -iE "^(x-nextjs|cache)"'
show 'curl -s $P | wc -c'
show 'curl -s $P | grep -o "<h1>[^<]*</h1>"'
show 'curl -s $P | grep -o "<link rel=\"preload\" as=\"image\"" | wc -l'
show 'node $D/vitals.mjs http://localhost:'"$PORT"'/catalog/tea-01 5'
show 'node $D/vitals.mjs http://localhost:'"$PORT"'/catalog/tea-01 5 --slow'
show 'node $D/reporter.mjs http://localhost:'"$PORT"'/catalog 3 click'

cp "$here/lh-summary.mjs" "$tmp/"
cwd=$PWD
cd "$tmp" || exit 1
echo '$ mktemp -d && cd that folder'
echo '$ npm install lighthouse@13.8.0'
timeout 180 npm install lighthouse@13.8.0 --silent >/dev/null 2>&1 \
  || { echo "npm install lighthouse failed" >&2; exit 1; }
URL="$P"
for mode in simulate devtools; do
  for i in 1 2 3; do
    extra=(--throttling-method="$mode")
    if [ "$i" = 1 ]; then
      echo '$ npx lighthouse $P --only-categories=performance \'
      echo '    --chrome-flags="--headless=new --no-sandbox" \'
      echo "    --throttling-method=$mode"
    fi
    timeout 120 npx lighthouse "$URL" --only-categories=performance \
      --chrome-flags="--headless=new --no-sandbox" --quiet "${extra[@]}" \
      --output=json --output-path="$mode-$i.json" >/dev/null 2>&1 \
      || { echo "lighthouse $mode run $i failed" >&2; exit 1; }
  done
  show "node lh-summary.mjs $mode-*.json"
done
cd "$cwd" || exit 1
