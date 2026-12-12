#!/usr/bin/env bash
# file: examples/3.9/meta-app/probe-og.sh
# Usage: bash examples/3.9/meta-app/probe-og.sh [case]   (no case: run all cases)
# Cases: field nobase base broken fixed group
# Section 3.9.4: Open Graph tags from generateMetadata, the metadataBase warning, the
# opengraph-image file convention and an ImageResponse that fails. curl only; the hash
# in the image path comes from the build and is read back from the page's own tag.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3383
CAT='app/catalog/[sku]/page.tsx'
OGF='app/catalog/[sku]/opengraph-image.tsx'
GRP='app/(g)'
trap 'stop_next; rm -rf app/layout.tsx "$OGF" "$GRP" server.log card.png .next; cp variants/page-plain.tsx "$CAT"' EXIT

reset() { stop_next; rm -rf .next app/layout.tsx "$OGF" "$GRP" server.log card.png
  cp variants/page-plain.tsx "$CAT"; }
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }

ogtags() {  # ogtags: the og: tags of the product page, wrapped to fit the page
  echo "\$ curl -s localhost:$PORT/catalog/tea-01 \\"
  echo "> | grep -o '<meta property=\"og:[^>]*>' | fold -s -w 88 | sed 's/ *\$//'"
  curl -s "localhost:$PORT/catalog/tea-01" | grep -o '<meta property="og:[^>]*>' \
    | fold -s -w 88 | sed 's/ *$//'
}
place() {  # place <layout variant> <page variant> [image variant]
  run cp "variants/$1.tsx" app/layout.tsx
  run cp "variants/$2.tsx" "$CAT"
  [ -n "${3:-}" ] && run cp "variants/$3.tsx" "$OGF"
  return 0
}
table() {  # table: build once and print the route table lines of the image route
  echo "\$ npm run build | grep -F opengraph-image"
  build_table | grep -F opengraph-image
}
imgpath() {  # imgpath: the image path (after the origin) from og:image
  curl -s "localhost:$PORT/catalog/tea-01" \
    | grep -o '<meta property="og:image" content="[^"]*"' \
    | sed 's#.*content="https\?://[^/]*##; s#"$##'
}

case_field() {
  place layout-base page-og
  build_quiet; start_next "$PORT"
  ogtags
}
case_nobase() {
  place layout-plain page-og og-image
  table; start_next "$PORT"
  ogtags
  show "grep -F metadataBase server.log | fold -s -w 88 | sed 's/ *\$//'"
}
case_base() {
  place layout-base page-og og-image
  table; start_next "$PORT"
  ogtags
  local p; p=$(imgpath)
  show "IMG='localhost:$PORT$p'"
  show "curl -s -D - -o /dev/null \"\$IMG\" | grep -i '^HTTP\|^content-type\|^cache-control'"
  show "curl -s -o card.png \"\$IMG\"; identify -format '%m %wx%h %b\\n' card.png"
  show "curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/catalog/tea-01/opengraph-image"
  show "curl -s -o /dev/null -w '%{http_code} %{content_type}\n' \"\${IMG/tea-01/nope}\""
}
case_broken() {
  place layout-base page-og og-image-broken
  table; start_next "$PORT"
  local p; p=$(imgpath)
  show "IMG='localhost:$PORT$p'"
  show "curl -s -o /dev/null -w '%{http_code}\n' \"\$IMG\""
  sleep 3
  show "grep -i -e error -e failed server.log | fold -s -w 88 | sed 's/ *\$//'"
}
case_fixed() {
  place layout-base page-og og-image-fixed
  table; start_next "$PORT"
  local p; p=$(imgpath)
  show "IMG='localhost:$PORT$p'"
  show "curl -s -o /dev/null -w '%{http_code} %{content_type}\\n' \"\$IMG\""
}

case_group() {  # the same card file inside a route group gets a path suffix
  place layout-base page-og og-image
  run mkdir -p 'app/(g)/promo/[sku]'
  run cp variants/page-og.tsx 'app/(g)/promo/[sku]/page.tsx'
  run cp variants/og-image.tsx 'app/(g)/promo/[sku]/opengraph-image.tsx'
  run cp app/catalog/loading.tsx 'app/(g)/promo/loading.tsx'
  table; start_next "$PORT"
  show "curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/promo/tea-01/opengraph-image"
}

if [ $# -gt 0 ]; then cases=("$@"); else cases=(field nobase base broken fixed group); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
