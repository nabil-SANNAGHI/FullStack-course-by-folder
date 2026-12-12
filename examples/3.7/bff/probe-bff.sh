#!/usr/bin/env bash
# file: examples/3.7/bff/probe-bff.sh
# Usage: PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright bash examples/3.7/bff/probe-bff.sh
# Builds the fixture twice (plain store, then globalThis store), calls the routes and
# the cart page, then compares self-fetch with a direct call and builds a broken page.
# Varying between runs: nothing observed (process ids are not printed).
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
PORT=3178
export UPSTREAM_KEY=demo-upstream-key-not-real
cleanup() {
  stop_next
  rm -rf app/api/bump app/api/count app/api/products app/api/overview
  rm -rf app/cart app/direct app/selffetch app/selffetch-broken
  rm -rf src server.log build.log .next tsconfig.tsbuildinfo
  rm -rf auth
}
trap cleanup EXIT
cleanup
mkdir -p src app/cart
for r in bump count products overview; do cp -r "../bff/routes/$r" "app/api/$r"; done
cp ../bff/pages/cart/* app/cart/
cp -r ../bff/pages/direct app/direct
cp -r ../bff/pages/selffetch app/selffetch
cp ../bff/src/catalog.ts ../bff/src/upstream.ts src/
cp ../../../acme-orders/web-next/src/shop/session.ts src/session.ts
# session.ts imports ../auth/session since Section 3.8.11: copy that file beside src.
mkdir -p auth
cp ../../../acme-orders/web-next/src/auth/session.ts auth/session.ts

call() {  # call <command>: print it as typed, then run it (output folded to 88)
  echo "\$ $1"
  bash -c "$1" 2>&1 | fold -s -w 88 | sed 's/ *$//'
}
export API=localhost:$PORT/api
CART="curl -s localhost:$PORT/cart | grep -oP '(?<=Cart count: <!-- -->)[0-9]+'"

round() {  # round <store variant>: build with that store and walk the five steps
  cp "../bff/src/store.$1.ts" src/store.ts
  rm -rf .next
  echo "=== store.$1.ts"
  echo '$ npm run build   # route table only'
  build_table
  start_next $PORT
  call "curl -sw '\\n' -X POST \$API/bump"
  call "curl -sw '\\n' \$API/count"
  call "$CART"
  call "node ../bff/browser-cart.mjs $PORT"
  call "curl -sw '\\n' \$API/count"
  stop_next
}
echo '$ API=localhost:3178/api'
round plain
round shared

echo "=== self-fetch against a direct call (store.shared.ts build)"
start_next $PORT
call "curl -s localhost:$PORT/direct | grep -oP '(?<=direct call: <!-- -->)[0-9]+'"
echo '$ grep -c ROUTE-RAN server.log   # after /direct'
grep -c ROUTE-RAN server.log
call "curl -s localhost:$PORT/selffetch | grep -oP '(?<=self-fetch: <!-- -->)[0-9]+'"
echo '$ grep -c ROUTE-RAN server.log   # after /selffetch'
grep -c ROUTE-RAN server.log

echo "=== a BFF route: aggregate, trim, keep the key"
call "curl -s -o /dev/null -w '%{http_code} %{size_download} bytes\\n' \$API/overview"
call "curl -s -H 'Cookie: session=tok-ana' \$API/overview"
echo
echo "\$ curl -s -H 'Cookie: session=tok-ana' \$API/overview | grep -c \"\$UPSTREAM_KEY\""
curl -s -H 'Cookie: session=tok-ana' $API/overview | grep -c "$UPSTREAM_KEY"
stop_next

echo "=== the self-fetch page outside Suspense"
cp -r ../bff/broken/selffetch app/selffetch-broken
rm -rf .next
echo '$ npm run build   # with app/selffetch-broken added; error lines only'
echo "exit: $(npm run build >build.log 2>&1; echo $?)"
sed 's/\x1b\[[0-9;]*m//g' build.log | grep -E 'Error|error|selffetch' |
  fold -s -w 88 | sed 's/ *$//'
