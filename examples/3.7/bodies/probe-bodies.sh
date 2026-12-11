#!/usr/bin/env bash
# file: examples/3.7/bodies/probe-bodies.sh
# Usage: bash examples/3.7/bodies/probe-bodies.sh
# Copies the core, two routes and the tests into the handlers-app fixture, type-checks,
# runs the tests, builds, serves and posts good and bad bodies.
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
cleanup() {
  stop_next
  rm -rf app/api/lines app/api/naive src test server.log .next tsconfig.tsbuildinfo
}
trap cleanup EXIT
cleanup
mkdir -p src/api src/outside test
cp ../bodies/schema.ts ../bodies/core.ts src/api/
cp ../bodies/outside/*.ts src/outside/
cp ../bodies/test/*.ts test/
cp -r ../bodies/lines app/api/lines
cp -r ../bodies/naive app/api/naive

run() {  # run <command>: print it as typed, then run it (a failing exit is shown)
  echo "\$ $1"
  timeout 120 bash -c "$1" 2>&1 | fold -s -w 88 | sed 's/ *$//'
  echo "exit: ${PIPESTATUS[0]}"
}
run 'npx tsc --noEmit'
run "npx tsx --test --test-reporter=spec test/lines.test.ts |
  sed 's/ ([0-9.]*ms)//' | grep -E '^(✔|✖|ℹ (tests|pass|fail))'"
run "npx tsx --test --test-reporter=spec test/outside.test.ts |
  grep -E '^(cookies|cacheTag)|^ℹ (pass|fail)'"

echo '$ npm run build   # route table only'
build_table
start_next 3174
call() {  # call <command>: print it as typed, then run it (output folded to 88)
  echo "\$ $1"
  bash -c "$1" | fold -s -w 88 | sed 's/ *$//'
}
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/lines -b session=tok-ana -d '{'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/lines -b session=tok-ana \\
  -d '{\"tenant\":\"acme\",\"sku\":\"x\",\"quantity\":0}'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/lines -b session=tok-ana \\
  -d '{\"tenant\":\"acme\",\"sku\":\"tea-01\",\"quantity\":2}'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/lines -d '{}'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/lines -b session=tok-ana \\
  -d '{\"tenant\":\"globex\",\"sku\":\"tea-01\",\"quantity\":1}'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/lines -b session=tok-ana \\
  -d '{\"tenant\":\"acme\",\"sku\":\"zzz-99\",\"quantity\":1}'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/lines -b session=tok-ana \\
  -d '{\"tenant\":\"acme\",\"sku\":\"down-00\",\"quantity\":1}'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/naive -d '{'"
call "curl -s -w ' %{http_code}\\n' localhost:3174/api/naive \\
  -d '{\"tenant\":\"acme\",\"sku\":\"down-00\",\"quantity\":1}'"
sleep 1
call "grep -E 'SyntaxError|ECONNREFUSED' server.log"
