#!/usr/bin/env bash
# file: examples/3.6/lab-publish/probe-blank.sh
# Usage (repository root): bash examples/3.6/lab-publish/probe-blank.sh
# Section 3.6.11 experiment: which change makes the no-JavaScript POST on /catalog
# answer a whole document? One build and one fresh server per variant.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../../acme-orders/web-next"
layout=app/layout.tsx
page="app/(shop)/catalog/page.tsx"
config=next.config.ts
tmp=$(mktemp -d)
cp "$layout" "$tmp/layout"; cp "$page" "$tmp/page"; cp "$config" "$tmp/config"
server=0
restore() { cp "$tmp/layout" "$layout"; cp "$tmp/page" "$page"; cp "$tmp/config" "$config"; }
trap 'restore; [ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; true' EXIT

variant() { # label, then edits run by the caller before this call
  npm run build >/dev/null 2>&1
  setsid npm start -- -p 3191 >/dev/null 2>&1 &
  server=$!
  until curl -s -o /dev/null http://localhost:3191/catalog; do sleep 0.5; done
  printf '%-30s' "$1"
  node "$here/nojs-post.mjs" /catalog
  kill -- -"$server"; server=0; sleep 1
  restore
}
nolayout() { python3 - <<'PY'
p = "app/layout.tsx"
s = open(p).read()
start = s.index("<Suspense")
end = s.index("</Suspense>") + len("</Suspense>")
open(p, "w").write(s[:start] + "<p>Acme</p>" + s[end:])
PY
}
nocart() { python3 - <<'PY'
p = "app/(shop)/catalog/page.tsx"
s = open(p).read()
start = s.index("      <Suspense")
end = s.index("</Suspense>\n") + len("</Suspense>\n")
open(p, "w").write(s[:start] + s[end:])
PY
}

echo '$ cd acme-orders/web-next'
echo '$ bash ../../examples/3.6/lab-publish/probe-blank.sh'
variant "as built (two holes)"
nolayout; nocart; variant "no holes"
nocart; variant "layout hole only"
nolayout; variant "cart hole only"
sed -i 's#await getCatalog()#listProducts()#' "$page"
sed -i 's#import { getCatalog } from "../../../src/shop/getCatalog";#import { listProducts } from "../../../src/products/listProducts";#' "$page"
variant "holes, uncached read"
sed -i '1i export const instant = false;' "$page"; variant "holes, instant = false"
sed -i 's#partialPrefetching: true#partialPrefetching: false#' "$config"
variant "holes, partialPrefetching off"
