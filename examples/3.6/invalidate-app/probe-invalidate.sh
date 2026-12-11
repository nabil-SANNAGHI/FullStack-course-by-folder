#!/usr/bin/env bash
# file: examples/3.6/invalidate-app/probe-invalidate.sh
# Usage: bash examples/3.6/invalidate-app/probe-invalidate.sh   (after `npm run build`)
# For each button: starts `next start` fresh, then runs the browser probe against it.
# Every run starts from "cached price 100 (read 1) | live price 100".
set -u
cd "$(dirname "$0")"
run() {
  log=$(mktemp)
  npx next start -p 3172 >"$log" 2>&1 &
  until curl -s -o /dev/null "http://localhost:3172/shop"; do sleep 0.5; done
  echo "\$ node browser-invalidate.mjs \"$1\"${2:+ $2}"
  node browser-invalidate.mjs "$1" ${2:-}
  [ -n "${2:-}" ] && { echo "server log:"; grep "^cached read" "$log"; }
  pkill -f next-server
  sleep 1
}
for label in "write only" "refresh" "updateTag" "revalidateTag max" "revalidatePath"; do
  run "$label" ""
done
for label in "updateTag" "revalidateTag max"; do
  run "$label" "js-off"
done
