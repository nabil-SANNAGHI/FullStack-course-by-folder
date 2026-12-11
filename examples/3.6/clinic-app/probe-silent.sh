#!/usr/bin/env bash
# file: examples/3.6/clinic-app/probe-silent.sh
# Usage: export PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright
# Usage: bash examples/3.6/clinic-app/probe-silent.sh   (it builds first)
# Mistakes 1 and 2 of Section 3.6.12: a write with no invalidation, and redirect()
# inside try. Posts the forms with curl, as a browser without JavaScript would.
set -u
source "$(dirname "$0")/clinic-lib.sh"
build_quiet
start

echo "# 1. a write with no invalidation"
say "node examples/3.6/clinic-app/browser-silent.mjs"
node browser-silent.mjs

echo "# 2. redirect() inside try"
echo "# redirect inside try"
say "curl -si -F '\$ACTION_ID_...=' localhost:$PORT/trap" "| grep -iE '^(HTTP|location)'"
curl -si -F "$(actionid /trap trapped)=" "$BASE/trap" | grep -iE '^(HTTP|location)'
state
echo "# redirect after try"
say "curl -si -F '\$ACTION_ID_...=' localhost:$PORT/trap" "| grep -iE '^(HTTP|location)'"
curl -si -F "$(actionid /trap fixed)=" "$BASE/trap" | grep -iE '^(HTTP|location)'
state
say "grep -E '^(placeTrapped|placeFixed)' server.log"
grep -E '^(placeTrapped|placeFixed)' "$LOG"
