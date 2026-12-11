#!/usr/bin/env bash
# file: examples/3.6/actions-app/probe-pending.sh
# Usage: bash examples/3.6/actions-app/probe-pending.sh   (after `npm run build` here)
# Starts `next start`, runs the browser probe against /pending, prints the server log,
# then builds a Server Component that calls useFormStatus to show the real error.
set -u
cd "$(dirname "$0")"
log=$(mktemp)
npx next start -p 3166 >"$log" 2>&1 &
trap 'rm -rf app/broken-status; pkill -f next-server; true' EXIT
until curl -s -o /dev/null "http://localhost:3166/pending"; do sleep 0.5; done
echo '$ node browser-pending.mjs'
node browser-pending.mjs
echo '$ grep slowAdd server.log'
grep slowAdd "$log"
pkill -f next-server
mkdir app/broken-status
cp ../broken/status-in-server.tsx app/broken-status/page.tsx
echo '$ npm run build   # with a Server Component that calls useFormStatus'
npm run build 2>&1 | sed -E 's/\x1b\[[0-9;]*m//g' | grep -E -A1 "^\./app|^Error: You" \
  | fold -s -w 88 | head -8
rm -rf app/broken-status
npm run build >/dev/null 2>&1   # restore the good build
