#!/usr/bin/env bash
# file: examples/3.8/lab/probe-lab.sh
# Usage (repository root): bash examples/3.8/lab/probe-lab.sh
# Section 3.8.11 verification: the build table with proxy.ts, a curl matrix, then Chrome.
# Builds first, every wait is bounded, only the server it started is killed.
# Needs Chrome and Playwright (PLAYWRIGHT_DIR). Nothing printed is time-based.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders"
server=0
trap '[ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT
show() { echo "\$ $1"; eval "$1"; }

echo '$ cd acme-orders'
echo '$ npm run build:web-next | sed -n "/^Route/,\$p"'
npm run build:web-next | sed -n '/^Route/,$p'
if curl -s -o /dev/null --max-time 1 http://localhost:3281/; then
  echo "port 3281 is already in use; stop that server first" >&2
  exit 1
fi
setsid npm --prefix web-next run start -- -p 3281 >"$(mktemp)" 2>&1 &
server=$!
wait_for http://localhost:3281/catalog

export U=localhost:3281
echo '$ export U=localhost:3281'
head_def='h() { grep -iE "^(HTTP|location)"; }'
echo "\$ $head_def"
eval "$head_def"
show 'curl -si $U/old-products | h'
show 'curl -s $U/old-products | grep -o "<h1>[^<]*"'
show 'curl -si $U/backoffice | h'
show 'curl -si -b session=tok-ana $U/backoffice | h'
show 'curl -si -b session=anything $U/backoffice | h'
show 'curl -s -b session=anything $U/backoffice | grep -o "http-equiv=.refresh.[^>]*"'
show 'curl -si $U/staff/orders | h'
show 'curl -si $U/sign-in | h'
show 'curl -si $U/catalog | h'
show 'curl -si $U/ | h'

export API=$U/api
export ANA='-b session=tok-ana -b tenant=acme'
export TEA='{"sku":"tea-01","quantity":1}'
echo '$ export API=$U/api'
echo '$ export ANA="-b session=tok-ana -b tenant=acme"'
echo "\$ export TEA='$TEA'"
post_def='post() { curl -s -w " %{http_code}\n" $API/orders -d "$TEA" "$@"; }'
echo "\$ $post_def"
eval "$post_def"
show "post"
show "post \$ANA"
show "post -H 'Idempotency-Key: k-1'"
show "post -H 'Idempotency-Key: k-1' -b session=tok-ana -b tenant=globex"
show "post -H 'Idempotency-Key: k-2' \$ANA -H 'x-tenant-id: globex'"

echo '$ node ../examples/3.8/lab/browser-lab.mjs'
node "$here/browser-lab.mjs"
