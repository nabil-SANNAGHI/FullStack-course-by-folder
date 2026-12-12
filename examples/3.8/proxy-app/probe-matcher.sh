#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-matcher.sh
# Usage: bash examples/3.8/proxy-app/probe-matcher.sh [case]   (no case: run all cases)
# Cases: table forms inline
# Section 3.8.3: one build per proxy.ts variant, with the pages and the variant placed
# by explicit cp lines. The table case sends the same thirteen requests to four
# variants and counts the lines each request added to proxy.log.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3282
trap 'stop_next; rm -rf proxy.ts proxy.log server.log .next public app/backoffice app/staff' EXIT

reset() {
  stop_next
  rm -rf .next proxy.ts proxy.log server.log public app/backoffice app/staff
}
run() { echo "\$ $*"; "$@"; }

place_pages() {
  run cp -r variants/pages/backoffice app/backoffice
  run cp -r variants/pages/staff app/staff
  run mkdir public
  run cp variants/public/logo.png public/logo.png
}

# hit <url> [curl args]: truncate the log, send one request, print "status/N" where N
# is the number of proxy runs the request caused.
hit() {
  local url=$1
  shift
  : >proxy.log
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" "$@" "http://localhost:$PORT$url")
  sleep 0.2
  echo "$code/$(wc -l <proxy.log | tr -d ' ')"
}

case_table() {
  place_pages
  local variants="log matcher-lookahead matcher-exact matcher-star"
  local chunk urls
  local rows=()
  : >/dev/null
  for v in $variants; do
    run cp "variants/$v.ts" proxy.ts
    build_quiet
    start_next "$PORT"
    chunk=$(cd .next/static/chunks && ls ./*.js | head -1 | sed 's|^\./||')
    urls=("/" "/backoffice" "/backoffice?a=1" "/backoffice/" "/backoffice/publish"
      "/backoffice2" "/BACKOFFICE" "/backoffice.json" "/staff/orders" "/api/health"
      "/favicon.ico" "/_next/static/chunks/$chunk" "/_next/image?url=%2Flogo.png&w=32&q=75")
    local i=0
    for u in "${urls[@]}"; do
      rows[i]="${rows[i]:-}|$(hit "$u")"
      i=$((i + 1))
    done
    stop_next
    rm -rf .next proxy.ts
  done
  printf "%-39s %-6s %-10s %-12s %s\n" URL none lookahead /backoffice /backoffice/:path*
  local i=0 u
  for u in "${urls[@]}"; do
    IFS='|' read -r _ a b c d <<<"${rows[i]}"
    printf "%-39s %-6s %-10s %-12s %s\n" "$u" "$a" "$b" "$c" "$d"
    i=$((i + 1))
  done
}

case_forms() {
  run cp variants/matcher-forms.ts proxy.ts
  build_quiet
  start_next "$PORT"
  : >proxy.log
  local cmd
  for cmd in "/" "/catalog" "/catalog/x" "/api/health" "/api/health -H x-skip-proxy:1"; do
    echo "\$ curl -s -o /dev/null -w \"%{http_code}\\n\" localhost:$PORT$cmd"
    # shellcheck disable=SC2086
    curl -s -o /dev/null -w "%{http_code}\n" localhost:$PORT$cmd
  done
  sleep 0.2
  echo '$ cat proxy.log'
  cat proxy.log
}

case_inline() {
  place_pages
  run cp variants/inline.ts proxy.ts
  build_quiet
  start_next "$PORT"
  : >proxy.log
  local p
  for p in /backoffice /backoffice/publish /backoffice2 /backoffice/ /catalog; do
    echo "\$ curl -s -o /dev/null -w \"%{http_code}\\n\" localhost:$PORT$p"
    curl -s -o /dev/null -w "%{http_code}\n" "localhost:$PORT$p"
  done
  sleep 0.2
  echo '$ cat proxy.log'
  cat proxy.log
}

all="table forms inline"
for c in ${1:-$all}; do
  reset
  [ -z "${1:-}" ] && echo "\$ bash examples/3.8/proxy-app/probe-matcher.sh $c"
  "case_$c"
done
reset
