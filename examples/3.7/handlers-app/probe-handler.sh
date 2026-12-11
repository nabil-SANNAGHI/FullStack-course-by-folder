#!/usr/bin/env bash
# file: examples/3.7/handlers-app/probe-handler.sh
# Usage: bash examples/3.7/handlers-app/probe-handler.sh
# Builds the app, calls /api/hello with several methods, then builds a copy of the
# conflict example (a route.ts beside a page.tsx) and removes it again.
set -u
cd "$(dirname "$0")"
source ../probe-lib.sh
trap 'stop_next; rm -rf app/conflict server.log' EXIT
rm -rf app/conflict .next

echo '$ npm run build   # route table only'
build_table
start_next 3172
show() {  # show <label> <curl args> <grep pattern>: print the command, then run it
  echo "\$ curl $2 localhost:3172/api/hello | tr -d '\\r' | grep -iE '$3'"
  curl $2 localhost:3172/api/hello | tr -d '\r' | grep -iE "$3"
}
show GET -si '^(HTTP|content|cache)|^[{]'
show PUT "-si -X PUT" '^(HTTP|allow|Method)'
show HEAD -sI '^(HTTP|content)'
stop_next

echo '$ cp -r ../broken/conflict app/conflict && npm run build   # error lines only'
cp -r ../broken/conflict app/conflict
npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E 'Conflicting|Build error' |
  fold -s -w 88 | sed 's/ *$//'
echo "exit: ${PIPESTATUS[0]}"
