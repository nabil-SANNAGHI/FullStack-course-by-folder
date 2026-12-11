#!/usr/bin/env bash
# file: examples/3.6/lab-cart/probe-refresh.sh
# Usage (repository root): bash examples/3.6/lab-cart/probe-refresh.sh
# Section 3.6.10: the cart action with refresh() instead of revalidatePath(), built
# once with partialPrefetching true and once with false. It edits actions.ts as Section
# 3.6.10 or 3.6.11 leaves it (the import line differs), builds, starts a fresh server
# and drives Chrome. It restores both files it edits. Needs Chrome and Playwright.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders/web-next"
actions=src/shop/actions.ts
config=next.config.ts
tmp=$(mktemp -d)
cp "$actions" "$tmp/actions"
cp "$config" "$tmp/config"
server=0
trap 'cp "$tmp/actions" "$actions"; cp "$tmp/config" "$config"; [ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT

variant() {
  build_quiet
  setsid npm start -- -p 3191 >/dev/null 2>&1 &
  server=$!
  wait_for http://localhost:3191/catalog
  echo '$ node ../../examples/3.6/lab-cart/browser-lab.mjs count'
  node "$here/browser-lab.mjs" count
  kill -- -"$server"; server=0; sleep 1
}

echo '$ cd acme-orders/web-next'
echo '# run 1: refresh() instead of revalidatePath("/catalog"), partialPrefetching: true'
sed -i -e 's#revalidatePath("/catalog")#refresh()#' \
  -e 's#{ revalidatePath, updateTag }#{ refresh, updateTag }#' \
  -e 's#{ revalidatePath }#{ refresh }#' "$actions"
variant
echo '# run 2: the same, with partialPrefetching: false'
sed -i 's#partialPrefetching: true#partialPrefetching: false#' "$config"
variant
