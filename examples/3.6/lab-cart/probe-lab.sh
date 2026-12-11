#!/usr/bin/env bash
# file: examples/3.6/lab-cart/probe-lab.sh
# Usage (from the repository root): bash examples/3.6/lab-cart/probe-lab.sh
# Section 3.6.10 verification: the blocking-prerender failure, the build table, the
# static shell, then the browser probe against `next start`. Needs Chrome and Playwright.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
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
until curl -s -o /dev/null http://localhost:3191/catalog; do sleep 0.5; done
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

# Variants: the same action with refresh() instead of revalidatePath().
actions=$PWD/web-next/src/shop/actions.ts
config=$PWD/web-next/next.config.ts
cp "$actions" "$good.actions"
cp "$config" "$good.config"
trap 'cp "$good" "$layout"; cp "$good.actions" "$actions"; cp "$good.config" "$config"; [ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT
variant() {
  npm run build >/dev/null 2>&1
  setsid npm start -- -p 3191 >"$log" 2>&1 &
  server=$!
  until curl -s -o /dev/null http://localhost:3191/catalog; do sleep 0.5; done
  echo '$ node ../../examples/3.6/lab-cart/browser-lab.mjs count'
  node "$here/browser-lab.mjs" count
  kill -- -"$server"; server=0; sleep 1
}
echo '$ cd web-next'
cd web-next
echo "\$ sed -i 's#revalidatePath(\"/catalog\")#refresh()#' src/shop/actions.ts"
sed -i 's#revalidatePath("/catalog")#refresh()#' src/shop/actions.ts
echo "\$ sed -i 's#{ revalidatePath }#{ refresh }#' src/shop/actions.ts"
sed -i 's#{ revalidatePath }#{ refresh }#' src/shop/actions.ts
echo '$ npm run build > /dev/null && npm start -- -p 3191'
variant
echo "\$ sed -i 's#partialPrefetching: true#partialPrefetching: false#' next.config.ts"
sed -i 's#partialPrefetching: true#partialPrefetching: false#' next.config.ts
echo '$ npm run build > /dev/null && npm start -- -p 3191'
variant
