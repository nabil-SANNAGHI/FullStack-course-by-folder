#!/usr/bin/env bash
# file: examples/3.6/actions-app/probe-outcomes.sh
# Usage: bash examples/3.6/actions-app/probe-outcomes.sh   (it builds first)
# Posts the plain forms of /outcomes with curl, runs the browser probe against the
# same fresh `next start` server, then prints the lines the actions wrote to its log.
set -u
cd "$(dirname "$0")"
source ../probe-lib.sh
build_quiet
log=$(mktemp)
npx next start -p 3181 >"$log" 2>&1 &
trap 'pkill -f next-server; true' EXIT
wait_for "http://localhost:3181/outcomes"
url=http://localhost:3181/outcomes
page=$(curl -s "$url")
post() { # post <form id>: replay the form as a browser without JavaScript would
  local id
  id=$(echo "$page" | grep -o "<form id=\"$1\".*" | sed 's#</form>.*##' |
    grep -o 'name="\$ACTION_ID_[0-9a-f]*"' | sed 's/name="//;s/"//')
  curl -s -i -H 'Origin: http://localhost:3181' -F "$id=" -F sku=MUG-04 "$url" | tr -d '\r'
}
echo '$ curl -i -F ... localhost:3181/outcomes   # form "place", then "missing"'
post place | grep -E '^(HTTP|Location)'
post missing | grep -E '^(HTTP|Content-Type)'
post missing | grep -c 'Outcomes: not found'
echo '$ curl -i -F ... localhost:3181/outcomes   # form "boom", then "thrown"'
post boom | grep -E '^(HTTP|Content-Type)'
post boom | tail -n 1; echo
post thrown | grep -E '^(HTTP|Content-Type)'
post thrown | tail -n 1; echo
echo '$ curl -i -F ... localhost:3181/outcomes   # form "trapnf"'
post trapnf | grep -E '^(HTTP|Content-Type)'
echo '$ node browser-outcomes.mjs'
node browser-outcomes.mjs
echo '$ curl -s localhost:3181/outcomes   # the orders at the end'
curl -s "$url" | grep -o '<p id="orders">.*</p>' | sed 's/<[^>]*>//g'
echo '$ grep -E "^(place|open|boom|refuse|⨯ Error)" server.log | uniq -c'
grep -E '^(place|open|boom|refuse|⨯ Error)' "$log" | uniq -c
