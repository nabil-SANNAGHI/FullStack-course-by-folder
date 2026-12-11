#!/usr/bin/env bash
# file: examples/3.7/idempotent/probe-idempotent.sh
# Usage: bash examples/3.7/idempotent/probe-idempotent.sh
# Copies the core, the routes and the tests into the handlers-app fixture, type-checks,
# runs the tests, builds, serves and posts with and without an Idempotency-Key, then
# restarts the server. Varying between runs: which of two overlapping curls prints
# first (one gets 201, the other 200).
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
cleanup() {
  stop_next
  rm -rf app/api/orders app/api/late src test server.log .next tsconfig.tsbuildinfo
}
trap cleanup EXIT
cleanup
mkdir -p src/api test
cp ../idempotent/orders.ts src/api/orders.ts
cp ../idempotent/broken/late.ts src/api/late.ts
cp ../idempotent/test/*.ts test/
cp -r ../idempotent/orders app/api/orders
cp -r ../idempotent/late app/api/late

run() {  # run <command>: print it as typed, then run it (a failing exit is shown)
  echo "\$ $1"
  timeout 120 bash -c "$1" 2>&1 | fold -s -w 88 | sed 's/ *$//'
  echo "exit: ${PIPESTATUS[0]}"
}
run 'npx tsc --noEmit'
run "npx tsx --test --test-reporter=spec test/orders.test.ts |
  sed 's/ ([0-9.]*ms)//' | grep -E '^(✔|✖|ℹ (tests|pass|fail))'"

echo '$ npm run build   # route table only'
build_table
start_next 3179
call() {  # call <command>: print it as typed, then run it (output folded to 88)
  echo "\$ $1"
  bash -c "$1" | fold -s -w 88 | sed 's/ *$//'
}
echo '$ export API=localhost:3179/api'
export API=localhost:3179/api
ORDER='order() { curl -si $API/orders -b "session=$1" -H "Idempotency-Key: $2" -d "$3" |
  grep -iE "^(HTTP/|idempotent-replayed|\{)"; }'
echo "\$ $ORDER"
eval "$ORDER"
export -f order
TEA='{"sku":"tea-01","quantity":2}'
call "curl -s -w ' %{http_code}\\n' \$API/orders -b session=tok-ana \\
  -d '$TEA'"
call "order tok-ana k-1 '$TEA'"
call "order tok-ana k-1 '$TEA'"
call "order tok-ana k-1 '{\"sku\":\"tea-01\",\"quantity\":3}'"
call "order tok-ana k-2 '$TEA'"
call "order tok-bo k-1 '$TEA'"
call "curl -s -b session=tok-ana \$API/orders | grep -o '\"id\":\"o-[0-9]*\"'"
call "curl -s -o /dev/null -w '%{http_code}\\n' \$API/orders -b session=tok-ana \\
  -H 'Idempotency-Key: k-3' -d '$TEA' &
curl -s -o /dev/null -w '%{http_code}\\n' \$API/orders -b session=tok-ana \\
  -H 'Idempotency-Key: k-3' -d '$TEA' &
wait"
call "curl -s -b session=tok-ana \$API/orders | grep -o '\"id\":\"o-[0-9]*\"'"
call "curl -s -o /dev/null -w '%{http_code}\\n' \$API/late -b session=tok-bo \\
  -H 'Idempotency-Key: late-1' -d '$TEA' &
curl -s -o /dev/null -w '%{http_code}\\n' \$API/late -b session=tok-bo \\
  -H 'Idempotency-Key: late-1' -d '$TEA' &
wait"
call "curl -s -b session=tok-bo \$API/orders | grep -o '\"id\":\"o-[0-9]*\"'"
stop_next
echo '# stop the server, start it again (next start), then replay k-1'
start_next 3179
call "order tok-ana k-1 '$TEA'"
call "curl -s -b session=tok-ana \$API/orders | grep -o '\"id\":\"o-[0-9]*\"'"
