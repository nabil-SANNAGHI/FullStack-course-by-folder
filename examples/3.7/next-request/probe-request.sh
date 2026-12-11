#!/usr/bin/env bash
# file: examples/3.7/next-request/probe-request.sh
# Usage: bash examples/3.7/next-request/probe-request.sh
# Copies three routes and a RouteContext route into the handlers-app fixture, type-checks
# before and after `next typegen`, type-checks a broken file, builds, serves and calls.
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
cleanup() {
  stop_next
  rm -rf app/api/search app/api/whoami app/api/items app/api/typed app/api/noawait \
    server.log .next tsconfig.tsbuildinfo
}
trap cleanup EXIT
cleanup
for r in search whoami items typed; do cp -r "../next-request/$r" "app/api/$r"; done

run() {  # run <command>: print it as typed, then run it (a failing exit is shown)
  echo "\$ $1"
  timeout 120 bash -c "$1" 2>&1 | fold -s -w 88 | sed 's/ *$//'
  echo "exit: ${PIPESTATUS[0]}"
}
run 'npx tsc --noEmit'
run 'npx next typegen'
run 'npx tsc --noEmit'
cp -r ../broken/noawait app/api/noawait
run 'npx tsc --noEmit'
rm -rf app/api/noawait

echo '$ npm run build   # route table only'
build_table
start_next 3173
call() {  # call <command>: print it as typed, then run it
  echo "\$ $1"
  bash -c "$1"
}
call "curl -w '\n' -s 'localhost:3173/api/search?q=mug'"
call "curl -si -H 'Cookie: tenant=acme' localhost:3173/api/whoami | tr -d '\\r' |
  grep -iE '^(HTTP|content-type|set-cookie)|^[{]'"
call "curl -w '\n' -s localhost:3173/api/items/1"
call "curl -si localhost:3173/api/items/7 | tr -d '\\r' |
  grep -iE '^(HTTP|content-type)|^[{]'"
call "curl -w '\n' -s localhost:3173/api/typed/5"
call "curl -s -o /dev/null -w '%{http_code}\n' localhost:3173/api/items/abc"
