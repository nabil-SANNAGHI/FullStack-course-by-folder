#!/usr/bin/env bash
# file: examples/3.9/clinic/probe-clinic.sh
# Usage: bash examples/3.9/clinic/probe-clinic.sh [case]   (no case: run all cases)
# Cases: nobase flex sitemap blocked quality
# Section 3.9.12: five mistakes of Chapter 3.9 re-run on the fixtures of Sections
# 3.9.2-3.9.7 (variants/ files, placed by explicit cp). curl only; no browser, no
# crawler. Servers start in their own process group and are killed by pid.
set -u
set -o pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/../probe-lib.sh"
META="$HERE/../meta-app"
IMAGE="$HERE/../image-app"
MP=3393
IP=3394
CAT='app/catalog/[sku]/page.tsx'
OGF='app/catalog/[sku]/opengraph-image.tsx'
PUB=data/published.txt
clean_meta() { stop_next
  (cd "$META" && rm -rf .next app/layout.tsx "$OGF" app/about app/sitemap.ts server.log
   printf 'tea-01\ntea-02\ncup-02\n' > "$PUB"; cp variants/page-plain.tsx "$CAT"); }
clean_image() { stop_next
  (cd "$IMAGE" && rm -rf .next app/shop server.log out.bin
   cp variants/config-default.ts next.config.ts); }
trap 'clean_meta; clean_image' EXIT

run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
ogurl() {  # ogurl: the og:image URL of the product page
  echo "\$ curl -s localhost:$MP/catalog/tea-01 \\"
  echo "> | grep -o 'content=\"[^\"]*opengraph-image[^\"]*\"' | head -1"
  curl -s "localhost:$MP/catalog/tea-01" \
    | grep -o 'content="[^"]*opengraph-image[^"]*"' | head -1
}
place() {  # place <layout> <image>: layout, og-style page and image file
  run cp "variants/$1.tsx" app/layout.tsx
  run cp variants/page-og.tsx "$CAT"
  run cp "variants/$2.tsx" "$OGF"
  build_quiet; start_next "$MP"
}
imgpath() {
  curl -s "localhost:$MP/catalog/tea-01" \
    | grep -o 'content="http[^"]*opengraph-image[^"]*"' | head -1 | sed 's#.*content="https\?://[^/]*##; s#"$##'
}

case_nobase() {
  cd "$META"; clean_meta
  place layout-plain og-image
  ogurl
  stop_next; rm -rf .next
  place layout-base og-image
  ogurl
}
case_flex() {
  cd "$META"; clean_meta
  place layout-base og-image-broken
  show "IMG=localhost:$MP$(imgpath)"
  show "curl -s -o /dev/null -w '%{http_code}\\n' \"\$IMG\""
  sleep 3
  show "grep -i -e 'failed to pipe' -e 'explicit' server.log | fold -s -w 88 | sed 's/ *\$//'"
  stop_next; rm -rf .next
  run cp variants/og-image-fixed.tsx "$OGF"
  build_quiet; start_next "$MP"
  show "IMG=localhost:$MP$(imgpath)"
  show "curl -s -o /dev/null -w '%{http_code}\\n' \"\$IMG\""
}
case_sitemap() {
  cd "$META"; clean_meta
  run cp variants/layout-base.tsx app/layout.tsx
  run cp variants/sitemap-static.ts app/sitemap.ts
  build_quiet; start_next "$MP"
  show "echo tea-03 >> $PUB"
  show "curl -s localhost:$MP/sitemap.xml | grep -c tea-03"
  stop_next; rm -rf .next
  run cp variants/sitemap-dynamic.ts app/sitemap.ts
  build_quiet; start_next "$MP"
  show "curl -s localhost:$MP/sitemap.xml | grep -c tea-03"
}
case_blocked() {
  cd "$META"; clean_meta
  run cp variants/layout-plain.tsx app/layout.tsx
  run mkdir app/about
  run cp variants/about-headers.tsx app/about/page.tsx
  echo "\$ npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -A 2 'Route \"/about\"'"
  npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -A 2 'Route "/about"' \
    | fold -s -w 88 | sed 's/ *$//'
  rm -rf .next
  run cp variants/about-marker.tsx app/about/page.tsx
  echo "\$ npm run build | grep -F /about"
  build_table | grep -F /about
}
case_quality() {
  cd "$IMAGE"; clean_image
  show "export ASK_PORT=$IP"
  export ASK_PORT=$IP
  run cp variants/config-default.ts next.config.ts
  build_quiet; start_next "$IP"
  show "source ask.sh"
  echo "\$ ask 'url=%2Fproducts%2Ftea-01.jpg&w=640&q=80'"
  ask 'url=%2Fproducts%2Ftea-01.jpg&w=640&q=80'
  stop_next; rm -rf .next
  run cp variants/config-q80.ts next.config.ts
  build_quiet; start_next "$IP"
  echo "\$ ask 'url=%2Fproducts%2Ftea-01.jpg&w=640&q=80'"
  ask 'url=%2Fproducts%2Ftea-01.jpg&w=640&q=80'
}

if [ $# -gt 0 ]; then cases=("$@"); else cases=(nobase flex sitemap blocked quality); fi
for c in "${cases[@]}"; do
  echo "== $c =="
  "case_$c"
  stop_next
  echo
done
