#!/usr/bin/env bash
# file: examples/3.9/meta-app/probe-seo.sh
# Usage: bash examples/3.9/meta-app/probe-seo.sh [case]   (no case: run all cases)
# Cases: files frozen dynamic page
# Section 3.9.5: robots.ts and sitemap.ts (static and with connection()), the canonical
# link and a JSON-LD script. curl only; no crawler. Files are placed by explicit cp.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3384
CAT='app/catalog/[sku]/page.tsx'
PUB=data/published.txt
trap 'stop_next; rm -rf app/layout.tsx app/robots.ts app/sitemap.ts server.log .next
  printf "tea-01\ntea-02\ncup-02\n" > "$PUB"; cp variants/page-plain.tsx "$CAT"' EXIT

reset() { stop_next; rm -rf .next app/layout.tsx app/robots.ts app/sitemap.ts server.log
  printf 'tea-01\ntea-02\ncup-02\n' > "$PUB"; cp variants/page-plain.tsx "$CAT"; }
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
table() {  # table: build once, print the route table lines for the two files
  echo "\$ npm run build | grep -e robots -e sitemap"
  build_table | grep -e robots -e sitemap
}
heads() {  # heads <path>: status line and the headers that matter
  echo "\$ curl -si localhost:$PORT$1 \\"
  echo "> | grep -i '^HTTP\\|^content-type\\|^cache-control\\|^x-nextjs' | tr -d '\\r'"
  curl -si "localhost:$PORT$1" \
    | grep -i '^HTTP\|^content-type\|^cache-control\|^x-nextjs' | tr -d '\r'
}
sitemap_urls() {
  show "curl -s localhost:$PORT/sitemap.xml | grep -o '<loc>[^<]*</loc>'"
}

case_files() {
  run cp variants/layout-base.tsx app/layout.tsx
  run cp variants/robots.ts app/robots.ts
  run cp variants/sitemap-static.ts app/sitemap.ts
  table; start_next "$PORT"
  heads /robots.txt
  show "curl -s localhost:$PORT/robots.txt"
  heads /sitemap.xml
  show "curl -s localhost:$PORT/sitemap.xml"
  sitemap_urls
}
case_frozen() {
  run cp variants/layout-base.tsx app/layout.tsx
  run cp variants/sitemap-static.ts app/sitemap.ts
  table; start_next "$PORT"
  show "echo tea-03 >> $PUB"
  sitemap_urls
}
case_dynamic() {
  run cp variants/layout-base.tsx app/layout.tsx
  run cp variants/sitemap-dynamic.ts app/sitemap.ts
  table; start_next "$PORT"
  heads /sitemap.xml
  sitemap_urls
  show "echo tea-03 >> $PUB"
  sitemap_urls
}
case_page() {
  run cp variants/layout-base.tsx app/layout.tsx
  run cp variants/page-seo.tsx "$CAT"
  build_quiet; start_next "$PORT"
  show "curl -s localhost:$PORT/catalog/tea-01 | grep -o '<link rel=\"canonical\"[^>]*>'"
  show "curl -s localhost:$PORT/catalog/tea-01 | grep -o '<script type=\"application/ld+json\">'"
  show "curl -s localhost:$PORT/catalog/tea-01 | grep -o '{\"@context[^<]*'"
}

if [ $# -gt 0 ]; then cases=("$@"); else cases=(files frozen dynamic page); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
