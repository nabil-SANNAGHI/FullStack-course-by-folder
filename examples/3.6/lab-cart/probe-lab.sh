#!/usr/bin/env bash
# file: examples/3.6/lab-cart/probe-lab.sh
# Usage (from the repository root): bash examples/3.6/lab-cart/probe-lab.sh
# Section 3.6.10 verification: the blocking-prerender failure, the build table, the
# static shell, then the browser probe against `next start`. Needs Chrome and Playwright.
# The refresh() variants are in probe-refresh.sh.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders"
layout=$PWD/web-next/app/layout.tsx
good=$(mktemp)
server=0
cp "$layout" "$good"
trap 'cp "$good" "$layout"; [ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT

echo '$ cd acme-orders'
echo '$ npm run build:web-next 2>&1 | sed -n "/^Error: Route/,/^Learn/p" | fold -s -w 88'
cp "$here/../broken/lab-layout-unwrapped.tsx" "$layout"
npm run build:web-next 2>&1 | sed -n '/^Error: Route/,/^Learn/p' | fold -s -w 88 \
  | sed 's/ *$//'
cp "$good" "$layout"

echo '$ npm run build:web-next | sed -n "/^Route/,\$p"'
npm run build:web-next | sed -n '/^Route/,$p'
echo '$ grep -o "Tenant\.\.\.\|Cart: \.\.\.\|Green tea" web-next/.next/server/app/catalog.html'
grep -o 'Tenant\.\.\.\|Cart: \.\.\.\|Green tea' web-next/.next/server/app/catalog.html | uniq

log=$(mktemp)
setsid npm --prefix web-next run start -- -p 3191 >"$log" 2>&1 &
server=$!
wait_for http://localhost:3191/catalog
echo '$ curl -s -H "Cookie: tenant=acme; session=tok-ana" localhost:3191/catalog \'
echo '    | grep -o "data-cart-count=.[0-9]*."'
curl -s -H "Cookie: tenant=acme; session=tok-ana" localhost:3191/catalog \
  | grep -o 'data-cart-count=.[0-9]*.'
echo '$ node ../examples/3.6/lab-cart/browser-lab.mjs'
node "$here/browser-lab.mjs"
echo '$ curl -s -H "Cookie: tenant=acme; session=tok-ana" localhost:3191/catalog \'
echo '    | grep -o "data-cart-count=.[0-9]*."'
curl -s -H "Cookie: tenant=acme; session=tok-ana" localhost:3191/catalog \
  | grep -o 'data-cart-count=.[0-9]*.'
kill -- -"$server"; server=0; sleep 1
