#!/usr/bin/env bash
# file: examples/3.7/get-caching/probe-get.sh
# Usage: bash examples/3.7/get-caching/probe-get.sh
# Copies the routes into the handlers-app fixture, builds, serves and calls them, then
# builds three broken variants one at a time. Needs PLAYWRIGHT_DIR for the publish step.
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
routes="static clock random search cookie conn cached frozen live tagged"
cleanup() {
  stop_next
  for r in $routes boom boom-conn force-static; do rm -rf "app/api/$r"; done
  rm -rf app/admin src server.log .next tsconfig.tsbuildinfo
}
trap cleanup EXIT
cleanup
mkdir -p src app/admin
cp ../get-caching/src/*.ts src/
cp ../get-caching/admin/* app/admin/
for r in $routes; do cp -r "../get-caching/routes/$r" "app/api/$r"; done

echo '$ npm run build   # route table only'
build_table
start_next 3175
call() {  # call <command>: print it as typed, then run it (output folded to 88)
  echo "\$ $1"
  bash -c "$1" | fold -s -w 88 | sed 's/ *$//'
}
twice() {  # twice <path>: two requests, one line each
  call "curl -sw '\\n' localhost:3175/api/$1; curl -sw '\\n' localhost:3175/api/$1"
}
call "curl -si localhost:3175/api/static | tr -d '\\r' |
  grep -iE '^(HTTP|cache-control|x-nextjs-cache)|^[{]'"
twice static
twice random
twice cached
call "curl -si localhost:3175/api/cached | tr -d '\\r' | grep -iE '^cache-control'"
twice clock
twice conn
call "curl -sw '\\n' 'localhost:3175/api/search?q=a'"
call "curl -sw '\\n' 'localhost:3175/api/search?q=b'"
call "curl -sw '\\n' -H 'Cookie: tenant=acme' localhost:3175/api/cookie"

shop() {  # shop <path>: the SKUs a route lists
  echo "\$ curl -s localhost:3175/api/$1 | grep -o '\"sku\":\"[a-z0-9-]*\"' | tr '\\n' ' '"
  curl -s "localhost:3175/api/$1" | grep -o '"sku":"[a-z0-9-]*"' | tr '\n' ' '
  echo
}
echo "--- before the publish"
for r in frozen live tagged; do shop $r; done
echo '$ node examples/3.7/get-caching/browser-publish.mjs 3175'
node ../get-caching/browser-publish.mjs 3175
echo "--- after the publish"
for r in frozen live tagged; do shop $r; done
stop_next

variant() {  # variant <name> <note>: build with one broken route added
  cp -r "../get-caching/broken/$1" "app/api/$1"
  echo "\$ npm run build   # with app/api/$1 added; $2"
  rm -rf .next
  npm run build >build.log 2>&1
  echo "exit: $?"
  sed 's/\x1b\[[0-9;]*m//g' build.log |
    grep -E "Error|error|secret|not compatible|api/$1" | fold -s -w 88 | sed 's/ *$//'
}
variant boom "error lines only"
rm -rf app/api/boom
variant force-static "error lines only"
rm -rf app/api/force-static
variant boom-conn "route line only"
start_next 3175
call "curl -s -w ' %{http_code} bytes:%{size_download}\\n' localhost:3175/api/boom-conn"
sleep 1
call "grep -E 'secret detail' server.log | head -1"
rm -f build.log
