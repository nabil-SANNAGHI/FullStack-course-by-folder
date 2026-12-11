#!/usr/bin/env bash
# file: examples/3.6/clinic-app/probe-double.sh
# Usage: export PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright
#        bash examples/3.6/clinic-app/probe-double.sh   (it builds first)
# Mistake 3 of Section 3.6.12: double submit. Chrome double-clicks three forms, then
# curl sends two overlapping POSTs to the naive action and to the idempotent one.
set -u
source "$(dirname "$0")/clinic-lib.sh"
build_quiet
start
reset() { curl -s -X POST "$BASE/api/reset" >/dev/null; }

echo "# 3. double click in Chrome, JavaScript on"
say "node examples/3.6/clinic-app/browser-double.mjs"
node browser-double.mjs

echo "# 3. two overlapping POSTs with curl"
reset
naive=$(actionid /double naive)
echo "# no request id, twice, together"
say "curl -s -o /dev/null -F '\$ACTION_ID_...=' localhost:$PORT/double &"
curl -s -o /dev/null -F "$naive=" "$BASE/double" & a=$!
curl -s -o /dev/null -F "$naive=" "$BASE/double" & b=$!
wait $a $b
state
reset
once=$(actionid /double once-plain)
echo "# the same request id, twice, together"
say "curl -s -o /dev/null -F '\$ACTION_ID_...=' -F requestId=req-1" "localhost:$PORT/double &"
curl -s -o /dev/null -F "$once=" -F requestId=req-1 "$BASE/double" & a=$!
curl -s -o /dev/null -F "$once=" -F requestId=req-1 "$BASE/double" & b=$!
wait $a $b
state
echo "# a new request id, once"
say "curl -s -o /dev/null -w '%{http_code}\\n' -F '\$ACTION_ID_...='" "-F requestId=req-2 localhost:$PORT/double"
curl -s -o /dev/null -w '%{http_code}\n' -F "$once=" -F requestId=req-2 "$BASE/double"
state
say "grep -E '^orderOnce' server.log"
grep -E '^orderOnce' "$LOG"
