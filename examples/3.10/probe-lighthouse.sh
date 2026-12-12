#!/usr/bin/env bash
# file: examples/3.10/probe-lighthouse.sh
# Usage (repository root): bash examples/3.10/probe-lighthouse.sh
# Section 3.10.4: Lighthouse 13.8.0, installed into a mktemp -d (never a dependency of
# acme-orders or of the fixture), 5 runs of the product page in simulate mode and 5 in
# devtools mode against `next start` on loopback, then the budget test red and green.
# Every wait is bounded; only the server this script started is killed. Port 3483.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
PORT=3483
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
tmp=$(mktemp -d)
orig=$(mktemp -d)
cp "app/(shop)/catalog/_components/AddToCartForm.tsx" "$orig/AddToCartForm.tsx"
restore() {
  stop_next
  cp "$orig/AddToCartForm.tsx" "app/(shop)/catalog/_components/AddToCartForm.tsx"
  rm -rf src/shop/state.ts server.log .next "$tmp" "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
rm -rf .next
build_quiet
start_next "$PORT"

cp lh-summary.mjs "$tmp/" 2>/dev/null || cp ../lh-summary.mjs "$tmp/"
cd "$tmp" || exit 1
echo '$ mktemp -d && cd that folder'
echo '$ npm install lighthouse@13.8.0'
timeout 180 npm install lighthouse@13.8.0 --silent >/dev/null 2>&1 \
  || { echo "npm install lighthouse failed" >&2; exit 1; }
echo '$ npx lighthouse --version'
npx lighthouse --version
echo '$ sed -n 420,424p node_modules/lighthouse/core/config/default-config.js'
sed -n 420,424p node_modules/lighthouse/core/config/default-config.js

URL="http://localhost:$PORT/catalog/tea-01"
for mode in simulate devtools; do
  for i in 1 2 3 4 5; do
    extra=()
    [ "$mode" = devtools ] && extra=(--throttling-method=devtools)
    if [ "$i" = 1 ]; then
      echo '$ CHROME_PATH=/usr/bin/google-chrome npx lighthouse \'
      echo "    $URL --only-categories=performance \\"
      echo '    --chrome-flags="--headless=new --no-sandbox" --quiet \'
      if [ "$mode" = devtools ]; then
        echo '    --throttling-method=devtools \'
      fi
      echo "    --output=json --output-path=$mode-1.json"
    fi
    timeout 120 npx lighthouse "$URL" --only-categories=performance \
      --chrome-flags="--headless=new --no-sandbox" --quiet "${extra[@]}" \
      --output=json --output-path="$mode-$i.json" >/dev/null 2>&1 \
      || { echo "lighthouse $mode run $i failed" >&2; exit 1; }
  done
  show "node lh-summary.mjs $mode-*.json$([ "$mode" = simulate ] && echo ' --detail')"
done
cd "$here/perf-app" || exit 1

show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
stop_next
show "cp ../variants/zod-split/state.ts src/shop/state.ts"
show "cp ../variants/zod-split/AddToCartForm.tsx app/\\(shop\\)/catalog/_components/"
rm -rf .next
build_quiet
echo "build: passed"
start_next "$PORT"
show "node budget.mjs http://localhost:$PORT /catalog 650000; echo \"exit code: \$?\""
