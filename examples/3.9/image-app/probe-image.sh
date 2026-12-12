#!/usr/bin/env bash
# file: examples/3.9/image-app/probe-image.sh
# Usage: bash examples/3.9/image-app/probe-image.sh [case]   (no case: run all cases)
# Cases: variants hero bare optimizer formats
# Section 3.9.6: <Image> HTML, the preload link, the optimizer's answers. curl only;
# no browser. Files are placed by explicit cp; the exit trap restores the fixture.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3385
trap 'stop_next; rm -rf app/shop server.log .next
  cp variants/config-default.ts next.config.ts' EXIT

reset() { stop_next; rm -rf .next app/shop server.log; mkdir app/shop
  cp variants/config-default.ts next.config.ts; }
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
show2() {  # show2 <text printed after $> <command run>: text may wrap lines
  echo "\$ $1"; eval "$2"; }
page() {  # page <variant>: place the page, build, start
  run cp "variants/page-$1.tsx" app/shop/page.tsx
  build_quiet; start_next "$PORT"
}
setu() {  # setu: define U, the optimizer URL used by the requests below
  show "U='localhost:$PORT/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'"
}
heads() {  # heads <accept>: the headers that matter for the optimizer URL
  echo "\$ curl -si -H 'Accept: $1' \"\$U\" \\"
  echo "> | grep -ai -e '^HTTP' -e '^content-' -e '^vary' -e '^cache-control' \\"
  echo "> -e '^x-nextjs' | tr -d '\\r'"
  curl -si -H "Accept: $1" "$U" \
    | grep -ai -e '^HTTP' -e '^content-' -e '^vary' -e '^cache-control' \
      -e '^x-nextjs' | tr -d '\r'
}
fetch() {  # fetch <accept>: content type and byte count of the answer
  echo "\$ curl -s -o /dev/null -H 'Accept: $1' \"\$U\" \\"
  echo "> -w '%{http_code} %{content_type} %{size_download}\\n'"
  curl -s -o /dev/null -H "Accept: $1" "$U" \
    -w '%{http_code} %{content_type} %{size_download}\n'
}

case_variants() {
  page variants
  show "curl -s localhost:$PORT/shop | node summarize-img.mts"
}
case_hero() {
  page hero
  show2 "curl -s localhost:$PORT/shop | grep -o '<link rel=\"preload\" as=\"image\"[^>]*>' \\
> | sed 's/&amp;/\\&/g; s/ imageS/\\n  imageS/g; s/\\([0-9]w\\), /\\1,\\n  /g'" \
    "curl -s localhost:$PORT/shop | grep -o '<link rel=\"preload\" as=\"image\"[^>]*>' \
    | sed 's/&amp;/\\&/g; s/ imageS/\\n  imageS/g; s/\\([0-9]w\\), /\\1,\\n  /g'"
  show "curl -s localhost:$PORT/shop | node summarize-img.mts"
}
case_bare() {
  page bare
  show "curl -s localhost:$PORT/shop | node summarize-img.mts"
  show "grep -ci -e warn -e error server.log"
}
case_optimizer() {
  page hero; setu
  show "ls -l public/products/tea-01.jpg | cut -d' ' -f5,9"
  heads 'image/webp'
  heads 'image/webp'
  fetch 'image/webp'
  show2 "curl -s -H 'Accept: image/webp' \"\$U\" \\
> | identify -format '%m %wx%h\\n' -" \
    "curl -s -H 'Accept: image/webp' \"$U\" | identify -format '%m %wx%h\\n' -"
  show "find .next/cache/images -type f | wc -l"
}
case_formats() {
  page hero; setu
  echo "-- default config"
  fetch 'image/avif'
  fetch 'image/png'
  fetch 'image/avif,image/webp,*/*'
  stop_next; rm -rf .next
  run cp variants/config-avif.ts next.config.ts
  build_quiet; start_next "$PORT"
  echo "-- formats: avif, webp"
  fetch 'image/avif,image/webp,*/*'
  fetch 'image/webp'
  fetch 'image/png'
}

if [ $# -gt 0 ]; then cases=("$@"); else cases=(variants hero bare optimizer formats); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
