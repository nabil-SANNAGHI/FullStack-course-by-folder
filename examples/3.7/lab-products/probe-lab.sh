#!/usr/bin/env bash
# file: examples/3.7/lab-products/probe-lab.sh
# Usage (from the repository root): bash examples/3.7/lab-products/probe-lab.sh
# Section 3.7.10 verification: build table, the three routes with curl, a publish in
# Chrome through the Section 3.6.11 action, the list again. Runs 2 and 3 add a handler
# that reads the store directly, first with the Section 3.6 plain-array listProducts.ts,
# then with the singleton. Builds first, every wait is bounded, the original file is
# restored and the extra route removed at the end. Varying: uptimeSeconds, at.
# Needs Chrome and Playwright (PLAYWRIGHT_DIR).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders"
target=$PWD/web-next/src/products/listProducts.ts
original=$(mktemp)
cp "$target" "$original"
server=0
direct=$PWD/web-next/app/api/direct
trap 'cp "$original" "$target"; rm -rf "$direct"; \
  [ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT

start() {
  if curl -s -o /dev/null --max-time 1 http://localhost:3180/; then
    echo "port 3180 is already in use; stop that server first" >&2
    exit 1
  fi
  setsid npm --prefix web-next run start -- -p 3180 >"$(mktemp)" 2>&1 &
  server=$!
  wait_for http://localhost:3180/catalog
}
stop() { kill -- -"$server"; server=0; sleep 1; }
call() {  # call <command>: print it as typed, then run it
  echo "\$ $1"
  bash -c "$1" | awk 1 | fold -s -w 88 | sed 's/ *$//'
}
export API=localhost:3180/api

echo '$ cd acme-orders'
echo '$ npm run build:web-next | sed -n "/^Route/,\$p"'
npm run build:web-next | sed -n '/^Route/,$p'
start
echo '$ export API=localhost:3180/api'
call "curl -si \$API/products | grep -iE '^(HTTP/|content-type|cache-control|x-nextjs)'"
call "curl -s \$API/products | grep -o '{\"sku[^}]*}'"
call "curl -s -b tenant=acme \$API/products/tea-01"
call "curl -s -w ' %{http_code}\\n' \$API/products/nope-99"
call "for i in 1 2; do curl -s \$API/health; echo; sleep 2; done"
echo '$ node ../examples/3.7/lab-products/browser-publish.mjs'
node "$here/browser-publish.mjs"
call "curl -s \$API/products | grep -o '\"sku\":\"[^\"]*\"'"
call "curl -s localhost:3180/catalog | grep -o 'Enamel mug' | uniq"
stop

# Runs 2 and 3: a handler that reads listProducts() itself, then a publish in Chrome.
direct_run() {  # direct_run <title> <listProducts.ts to use>
  echo "# $1"
  cp "$2" "$target"
  mkdir -p "$direct"
  cp "$here/direct-route.ts" "$direct/route.ts"
  call "npm run build:web-next | grep -E 'api/(products|direct)'"
  start
  echo "\$ node ../examples/3.7/lab-products/browser-publish.mjs | grep -E \"^(POST|now)\""
  node "$here/browser-publish.mjs" | grep -E '^(POST|now)'
  call "curl -s \$API/products | grep -o '\"sku\":\"[^\"]*\"' | tail -1"
  call "curl -s \$API/direct | grep -o '\"sku\":\"[^\"]*\"' | tail -1"
  stop
}
direct_run 'run 2: plain-array listProducts.ts (Section 3.6), plus /api/direct' \
  "$here/listProducts.plain.ts"
direct_run 'run 3: shared singleton listProducts.ts, plus /api/direct' "$original"

# Leave .next matching the real tree (a stale run-3 build would break `tsc -p web-next`).
cp "$original" "$target"
rm -rf "$direct"
npm run build:web-next >/dev/null 2>&1 || echo "final build failed" >&2
