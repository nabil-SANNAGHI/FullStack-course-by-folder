#!/usr/bin/env bash
# file: examples/3.6/actions-app/probe-seam.sh
# Usage: bash examples/3.6/actions-app/probe-seam.sh
# 1. Builds the app and looks for a server-only string in client and server output.
# 2. Reads /seam to see how an action that captured a variable is sent to the browser.
# 3. Builds two broken variants (copied in as routes, removed afterwards).
set -u
cd "$(dirname "$0")"
broken=../broken
trap 'rm -rf app/broken-inline app/broken-sync; pkill -f next-server; true' EXIT
rm -rf app/broken-inline app/broken-sync .next

echo '$ npm run build'
npm run build 2>&1 | grep -E 'Compiled|^[├└┌]'
echo '$ grep -rl MARGIN-FLOOR .next/static     # client files'
grep -rl 'MARGIN-FLOOR' .next/static
echo '$ grep -rl MARGIN-FLOOR .next/server --include=*.js     # server files'
grep -rl 'MARGIN-FLOOR' .next/server --include=*.js | sed 's/\[root-of-the-server\]__.*/[root-of-the-server]__<hash>._.js/'
echo '$ grep -rhoE "createServerReference.{0,60}reserve" .next/static'
grep -rhoE 'createServerReference\)\("[0-9a-f]+",.{0,60}"reserve"' .next/static |
  sed 's/\("[0-9a-f]\{12\}\)[0-9a-f]*"/\1..."/'
npx next start -p 3162 >/dev/null 2>&1 &
until curl -s -o /dev/null "http://localhost:3162/seam"; do sleep 0.5; done
page=$(curl -s "http://localhost:3162/seam")
echo '$ curl -s localhost:3162/seam | grep -c WAREHOUSE-EAST-7'
echo "$page" | grep -c 'WAREHOUSE-EAST-7'
echo '$ curl -s localhost:3162/seam | grep -o "name=\"[$]ACTION[^\"]*\""'
echo "$page" | grep -o 'name="[$]ACTION[^"]*"' | sed 's/\(_ID_.\{8\}\)[0-9a-f]*/\1.../'
pkill -f next-server

echo '$ next build   # "use server" inside a Client Component'
mkdir app/broken-inline && cp "$broken/inline-in-client.tsx" app/broken-inline/page.tsx
npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^\./app|^Error: (It|Only)' |
  cut -c1-90
rm -rf app/broken-inline

echo '$ next build   # a "use server" file that exports a non-function'
mkdir app/broken-sync
cp "$broken/sync-export.ts" app/broken-sync/sync-export.ts
cp "$broken/sync-export-page.tsx" app/broken-sync/page.tsx
sed -i 's#"./sync-export"#"./sync-export"#' app/broken-sync/page.tsx
npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^\./app|^Error: (It|Only)' |
  cut -c1-90
