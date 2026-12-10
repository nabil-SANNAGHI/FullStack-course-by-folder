#!/usr/bin/env bash
# file: examples/3.5/cache-app/probe.sh
# Usage: bash examples/3.5/cache-app/probe.sh <endpoint> [page]
# Starts the mock API and `next start` fresh, reads the counter twice, calls the
# invalidation endpoint, then reads the counter four more times.
set -u
cd "$(dirname "$0")"
endpoint="$1"
page="${2:-/}"
node ../../3.4/mock-api.mjs >/dev/null 2>&1 &
mock=$!
npx next start -p 3146 >/dev/null 2>&1 &
app=$!
trap 'kill $mock $app 2>/dev/null; pkill -f next-server; true' EXIT
until curl -s -o /dev/null "http://localhost:3146/api/revalidate-path-is-up" 2>/dev/null; do
  sleep 0.5
done
read_counter() {
  curl -s "http://localhost:3146$page" | grep -o 'data-counter="[0-9]*"'
}
echo "\$ curl -s localhost:3146$page  (twice)"
read_counter
read_counter
if [ "$endpoint" = "/publish" ]; then
  echo "\$ curl -s -F '\$ACTION_ID_...=' localhost:3146/publish   # the form POST"
  id=$(curl -s "http://localhost:3146/publish" | grep -o 'name="\$ACTION_ID_[0-9a-f]*"' | head -1 | sed 's/name="//;s/"//')
  curl -s -F "$id=" "http://localhost:3146/publish" | grep -o 'data-counter="[0-9]*"'
else
  echo "\$ curl -s localhost:3146$endpoint"
  curl -s "http://localhost:3146$endpoint"
  echo
fi
echo "\$ curl -s localhost:3146$page  (four times)"
for i in 1 2 3 4; do read_counter; sleep 1; done
