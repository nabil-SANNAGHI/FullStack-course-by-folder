#!/usr/bin/env bash
# file: examples/3.6/clinic-app/probe-serial.sh
# Usage: export PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright
#        bash examples/3.6/clinic-app/probe-serial.sh   (after `npm run build` here)
# Mistake 7 of Section 3.6.12: a value that cannot cross the seam, and a "use server"
# file that exports something that is not an async function.
set -u
source "$(dirname "$0")/clinic-lib.sh"
broken=../broken
trap 'rm -rf app/broken-sync; pkill -f next-server; true' EXIT
rm -rf app/broken-sync

echo "# 7. a returned value that cannot be serialised"
start
say "node examples/3.6/clinic-app/browser-serial.mjs"
node browser-serial.mjs >"$LOG.out" 2>&1; fold -s -w 88 "$LOG.out" | sed "s/ *$//"
say "grep Error server.log"
grep -E 'Error' "$LOG" | sed 's/\x1b\[[0-9;]*m//g' | uniq | fold -s -w 88 | sed "s/ *$//"
stop

echo "# 7. a non-async export from a \"use server\" file"
mkdir app/broken-sync
cp "$broken/sync-export.ts" app/broken-sync/sync-export.ts
cp "$broken/sync-export-page.tsx" app/broken-sync/page.tsx
say "npm run build"
npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^\./app|^Error: ' | fold -s -w 88 | sed "s/ *$//"
rm -rf app/broken-sync
npm run build >/dev/null 2>&1   # restore the good build for the other probes
