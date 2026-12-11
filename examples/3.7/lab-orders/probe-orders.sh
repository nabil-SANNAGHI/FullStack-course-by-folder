#!/usr/bin/env bash
# file: examples/3.7/lab-orders/probe-orders.sh
# Usage (from the repository root): bash examples/3.7/lab-orders/probe-orders.sh
# Section 3.7.11 verification: build table, the order statuses with curl, two
# concurrent posts with one key, then LiveCatalog in Chrome after a Section 3.6.11
# publish. Builds first, every wait is bounded, only the server it started is killed.
# (wait names the curl pids: a bare `wait` would also wait for the server.)
# Needs Chrome and Playwright (PLAYWRIGHT_DIR). Varying: nothing printed is time-based.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders"
server=0
trap '[ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT
call() {  # call <command>: print it as typed, then run it in this shell
  echo "\$ $1"
  eval "$1" | awk 1 | fold -s -w 88 | sed 's/ *$//'
}
export API=localhost:3181/api
export ANA='-b session=tok-ana -b tenant=acme'
export BO='-b session=tok-bo -b tenant=globex'
export TEA='{"sku":"tea-01","quantity":2}'

echo '$ cd acme-orders'
echo '$ npm run build:web-next | grep -E "api/orders|catalog "'
npm run build:web-next | grep -E 'api/orders|catalog '
if curl -s -o /dev/null --max-time 1 http://localhost:3181/; then
  echo "port 3181 is already in use; stop that server first" >&2
  exit 1
fi
setsid npm --prefix web-next run start -- -p 3181 >"$(mktemp)" 2>&1 &
server=$!
wait_for http://localhost:3181/catalog

echo '$ export API=localhost:3181/api'
echo '$ export ANA="-b session=tok-ana -b tenant=acme"'
echo '$ export BO="-b session=tok-bo -b tenant=globex"'
echo "\$ export TEA='$TEA'"
post_def='post() { curl -s -w " %{http_code}\n" $API/orders "$@"; }'
show_def='show() { curl -si $API/orders "$@" | grep -iE "^(HTTP/|idempotent|\{)"; }'
printf '$ %s\n$ %s\n' "$post_def" "$show_def"
eval "$post_def"
eval "$show_def"
call "show -d \"\$TEA\" -H 'Idempotency-Key: k-1'"
call "post -b session=tok-ana -b tenant=globex -d \"\$TEA\" -H 'Idempotency-Key: k-1'"
call "post \$ANA -d \"\$TEA\""
call "post \$ANA -d '{oops' -H 'Idempotency-Key: k-1'"
call "show \$ANA -d \"\$TEA\" -H 'Idempotency-Key: k-1'"
call "show \$ANA -d \"\$TEA\" -H 'Idempotency-Key: k-1'"
call "post \$ANA -d '{\"sku\":\"tea-01\",\"quantity\":3}' -H 'Idempotency-Key: k-1'"
call "post \$ANA -d '{\"sku\":\"nope-99\",\"quantity\":1}' -H 'Idempotency-Key: k-9'"
echo '$ for i in 1 2; do curl -s -o /dev/null -w "%{http_code}\n" $API/orders $ANA \'
echo '  -d "$TEA" -H "Idempotency-Key: k-2" & done; wait'
pids=()
for i in 1 2; do
  curl -s -o /dev/null -w "%{http_code}\n" $API/orders $ANA -d "$TEA" \
    -H "Idempotency-Key: k-2" &
  pids+=($!)
done
wait "${pids[@]}"
call "curl -s \$API/orders \$ANA | grep -o '\"id\":\"o-[0-9]*\"'"
call "curl -s \$API/orders \$BO"
call "show"
echo '$ node ../examples/3.7/lab-orders/browser-live.mjs'
node "$here/browser-live.mjs"
