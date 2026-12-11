#!/usr/bin/env bash
# file: examples/3.6/lab-publish/probe-publish.sh
# Usage (repository root): bash examples/3.6/lab-publish/probe-publish.sh
# Section 3.6.11 verification. Every run starts from the original actions.ts, applies
# its own edits, builds, starts a fresh `next start` (the product list lives in memory)
# and drives Chrome. The file is restored at the end. Needs Chrome and Playwright.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders/web-next"
actions=$PWD/src/shop/actions.ts
original=$(mktemp)
cp "$actions" "$original"
server=0
trap 'cp "$original" "$actions"; [ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT

# run <title> <browser mode> [sed edit]...
run() {
  local title=$1 mode=$2
  shift 2
  cp "$original" "$actions"
  for edit in "$@"; do sed -i "$edit" "$actions"; done
  echo "# $title"
  build_quiet
  setsid npm start -- -p 3191 >/dev/null 2>&1 &
  server=$!
  wait_for http://localhost:3191/catalog
  echo "\$ node ../../examples/3.6/lab-publish/browser-publish.mjs $mode"
  node "$here/browser-publish.mjs" "$mode"
  kill -- -"$server"; server=0; sleep 1
}

TAG='s#updateTag("products")#revalidateTag("products", "max")#'
IMPORT='s#{ revalidatePath, updateTag }#{ revalidatePath, revalidateTag }#'
PATHCALL='s#updateTag("products")#revalidatePath("/catalog")#'
NOREDIRECT='s#redirect("/catalog");#return { status: "idle" };#'

echo '$ cd acme-orders/web-next'
run 'run 1: updateTag and redirect, as written' full
run 'run 2: revalidateTag with "max", redirect kept' publish "$TAG" "$IMPORT"
run 'run 3: revalidatePath, redirect kept' publish "$PATHCALL"
# Without the redirect the writer stays on the form, so each reader's first request
# after the write shows what the invalidation call itself does.
run 'run 4: updateTag, no redirect' publish "$NOREDIRECT"
run 'run 5: revalidateTag with "max", no redirect' publish "$NOREDIRECT" "$TAG" "$IMPORT"
