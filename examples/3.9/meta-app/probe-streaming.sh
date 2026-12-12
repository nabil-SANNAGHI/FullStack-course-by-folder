#!/usr/bin/env bash
# file: examples/3.9/meta-app/probe-streaming.sh
# Usage: bash examples/3.9/meta-app/probe-streaming.sh [case]  (no case: run all cases)
# Cases: placement blocked static cache marker hole
# Section 3.9.3: where the title tag lands for three User-Agent strings (no real
# crawler is involved), and the Cache Components rule for generateMetadata. Files are
# placed by explicit cp lines; every wait is bounded by probe-lib.sh.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3382
CAT='app/catalog/[sku]/page.tsx'
trap 'stop_next; rm -rf app/layout.tsx app/about server.log .next; cp variants/page-plain.tsx "$CAT"' EXIT

reset() { stop_next; rm -rf .next app/layout.tsx app/about server.log
  cp variants/page-plain.tsx "$CAT"; }
run() { echo "\$ $*"; "$@"; }

place_about() {  # place_about <layout variant> <about variant>
  run cp "variants/$1.tsx" app/layout.tsx
  run mkdir app/about
  run cp "variants/$2.tsx" app/about/page.tsx
}
tags() {  # tags <user-agent> <path>: title and </head> in document order
  echo "\$ curl -s -A $1 localhost:$PORT$2 \\"
  echo "> | grep -o '<title>[^<]*</title>\\|</head>'"
  curl -s -A "$1" "localhost:$PORT$2" | grep -o '<title>[^<]*</title>\|</head>'
}
three() {  # three <path>: the same URL with three User-Agent strings
  tags curl/8.5.0 "$1"
  tags Googlebot/2.1 "$1"
  tags facebookexternalhit/1.1 "$1"
}
serve() { build_quiet; start_next "$PORT"; }

case_placement() {
  run cp variants/layout-template.tsx app/layout.tsx
  run cp variants/page-generate.tsx "$CAT"
  serve
  echo "\$ curl -s -D - -o /dev/null localhost:$PORT/catalog/tea-01"
  curl -s -D - -o /dev/null "localhost:$PORT/catalog/tea-01" \
    | grep -i '^HTTP\|^x-nextjs-postponed' | tr -d '\r'
  three /catalog/tea-01
}
case_blocked() {
  place_about layout-plain about-headers
  local cmd="npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^Route /,/^Learn/p'"
  echo "\$ npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' \\"
  echo "> | sed -n '/^Route /,/^Learn/p'"
  eval "$cmd" | fold -s -w 88 | sed 's/ *$//'
}
fixed() {  # fixed <layout variant> <about variant>: build must pass
  place_about "$1" "$2"
  echo "\$ npm run build | grep -F '/about'"
  local table
  table=$(build_table) || exit 1
  echo "$table" | grep -F '/about'
  start_next "$PORT"
  three /about
}
case_static() { fixed layout-plain about-static; }
case_cache() { fixed layout-plain about-cache; }
case_marker() { fixed layout-plain about-marker; }
case_hole() { fixed layout-hole about-headers; }

if [ $# -gt 0 ]; then cases=("$@"); else
  cases=(placement blocked static cache marker hole); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
