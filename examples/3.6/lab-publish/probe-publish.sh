#!/usr/bin/env bash
# file: examples/3.6/lab-publish/probe-publish.sh
# Usage (repository root): bash examples/3.6/lab-publish/probe-publish.sh
# Section 3.6.11 verification: build, then browser runs against `next start`, one fresh
# server per run (the product list lives in memory). Needs Chrome and Playwright.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../../acme-orders/web-next"
actions=$PWD/src/shop/actions.ts
good=$(mktemp)
cp "$actions" "$good"
server=0
trap 'cp "$good" "$actions"; [ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT
serve() {
  setsid npm start -- -p 3191 >/dev/null 2>&1 &
  server=$!
  until curl -s -o /dev/null http://localhost:3191/catalog; do sleep 0.5; done
}
stop() { kill -- -"$server"; server=0; sleep 1; }

echo '$ cd acme-orders/web-next'
echo '$ npm run build > /dev/null'
npm run build >/dev/null 2>&1
echo '$ npm start -- -p 3191'
serve
echo '$ node ../../examples/3.6/lab-publish/browser-publish.mjs'
node "$here/browser-publish.mjs" full
stop

try() {
  if [ "$1" != 'updateTag("products")' ]; then
    echo "\$ sed -i 's#updateTag(\"products\")#$1#' src/shop/actions.ts"
    sed -i "s#updateTag(\"products\")#$1#" "$actions"
    sed -i 's#{ revalidatePath, updateTag }#{ revalidatePath, revalidateTag }#' "$actions"
  fi
  echo '$ npm run build > /dev/null'
  npm run build >/dev/null 2>&1
  serve
  echo '$ node ../../examples/3.6/lab-publish/browser-publish.mjs publish'
  node "$here/browser-publish.mjs" publish
  stop
  cp "$good" "$actions"
}
try 'revalidateTag("products", "max")'
try 'revalidatePath("/catalog")'

# Without the redirect the writer stays on the form, so each reader's first request
# after the write shows what the invalidation call itself does.
try_plain() {
  echo "\$ sed -i 's#redirect(\"/catalog\");#return { status: \"idle\" };#' src/shop/actions.ts"
  sed -i 's#redirect("/catalog");#return { status: "idle" };#' "$actions"
  try "$1"
}
try_plain 'updateTag("products")'
try_plain 'revalidateTag("products", "max")'
