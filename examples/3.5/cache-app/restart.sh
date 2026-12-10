#!/usr/bin/env bash
# file: examples/3.5/cache-app/restart.sh
# Reads the cached counter, restarts only `next start`, reads it again. The mock API
# keeps counting, so a changed number proves the in-memory cache died with the process.
set -u
cd "$(dirname "$0")"
node ../../3.4/mock-api.mjs >/dev/null 2>&1 &
mock=$!
trap 'kill $mock 2>/dev/null; pkill -f next-server; true' EXIT
start() {
  npx next start -p 3146 >/dev/null 2>&1 &
  until curl -s -o /dev/null "http://localhost:3146/api/revalidate-path-is-up"; do
    sleep 0.5
  done
}
start
echo "\$ curl -s localhost:3146/  (twice)"
for i in 1 2; do curl -s http://localhost:3146/ | grep -o 'data-counter="[0-9]*"'; done
pkill -f next-server
sleep 1
start
echo "\$ curl -s localhost:3146/  (after restarting next start)"
curl -s http://localhost:3146/ | grep -o 'data-counter="[0-9]*"'
