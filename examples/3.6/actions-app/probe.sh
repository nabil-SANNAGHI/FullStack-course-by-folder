#!/usr/bin/env bash
# file: examples/3.6/actions-app/probe.sh
# Usage: bash examples/3.6/actions-app/probe.sh   (after `npm run build` here)
# Starts `next start` fresh, reads the page, posts the form as a browser without
# JavaScript would, then posts with an unknown Action ID.
set -u
cd "$(dirname "$0")"
log=$(mktemp)
npx next start -p 3160 >"$log" 2>&1 &
app=$!
trap 'kill $app 2>/dev/null; pkill -f next-server; true' EXIT
until curl -s -o /dev/null "http://localhost:3160/"; do sleep 0.5; done
lines() { grep -o 'data-lines="[0-9]*"'; }
echo '$ curl -s localhost:3160/'
page=$(curl -s "http://localhost:3160/")
echo "$page" | lines
id=$(echo "$page" | grep -o 'name="\$ACTION_ID_[0-9a-f]*"' | sed 's/name="//;s/"//')
echo "$page" | grep -o '<form[^>]*>'
echo "$id" | sed 's/\(.\{22\}\).*/\1.../'
echo "\$ curl -s -w ' %{http_code}' -F '\$ACTION_ID_...=' -F sku=MUG-01 localhost:3160/"
curl -s -w ' %{http_code}\n' -F "$id=" -F sku=MUG-01 "http://localhost:3160/" |
  grep -o 'data-lines="[0-9]*"\|[0-9]*$' | tr '\n' ' '
echo
echo '$ curl -s localhost:3160/'
curl -s "http://localhost:3160/" | lines
echo "\$ curl -s -o /dev/null -w '%{http_code}' -F '\$ACTION_ID_deadbeef=' localhost:3160/"
curl -s -o /dev/null -w '%{http_code}\n' -F '$ACTION_ID_deadbeef=' "http://localhost:3160/"
echo '$ grep addToCart server.log'
grep addToCart "$log"
