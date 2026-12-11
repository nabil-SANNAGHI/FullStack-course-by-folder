#!/usr/bin/env bash
# file: examples/3.6/actions-app/probe-validate.sh
# Usage: bash examples/3.6/actions-app/probe-validate.sh   (after `npm run build` here)
# Starts `next start`, runs the browser probe against /validate, and prints the
# server's log lines. Needs Google Chrome and Playwright (see browser-validate.mjs).
set -u
cd "$(dirname "$0")"
log=$(mktemp)
npx next start -p 3165 >"$log" 2>&1 &
trap 'rm -rf app/broken-state; pkill -f next-server; true' EXIT
until curl -s -o /dev/null "http://localhost:3165/validate"; do sleep 0.5; done
echo '$ node browser-validate.mjs'
node browser-validate.mjs
echo '$ grep addLine server.log'
grep addLine "$log"
pkill -f next-server
echo '$ npx tsc --noEmit   # a form whose action lacks the previous-state parameter'
mkdir app/broken-state
cp ../broken/no-previous-actions.ts app/broken-state/actions.ts
cp ../broken/no-previous-form.tsx app/broken-state/BrokenForm.tsx
sed -i 's#../actions-app/app/validate/schema#../validate/schema#' app/broken-state/*.ts*
sed -i 's#./no-previous-actions#./actions#' app/broken-state/*.ts*
npx tsc --noEmit 2>&1 | grep -m1 'error TS'
npx tsc --noEmit 2>&1 | grep -m1 "Type 'LineState' is not assignable"
