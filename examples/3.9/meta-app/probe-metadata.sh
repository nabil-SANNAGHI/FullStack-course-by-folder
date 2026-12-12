#!/usr/bin/env bash
# file: examples/3.9/meta-app/probe-metadata.sh
# Usage: bash examples/3.9/meta-app/probe-metadata.sh [case]   (no case: run all cases)
# Cases: base generate template absolute merge unknown both client
# Section 3.9.2: one build per layout and page variant, files placed by explicit cp
# lines. The tags are picked out with grep -o because their place in the HTML (head or
# body) is the subject of Section 3.9.3. Failing builds print from "Build error" on.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3381
PAGE='app/catalog/[sku]/page.tsx'
trap 'stop_next; rm -rf app/layout.tsx server.log .next; cp variants/page-plain.tsx "$PAGE"' EXIT

reset() { stop_next; rm -rf .next app/layout.tsx server.log; cp variants/page-plain.tsx "$PAGE"; }
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }

PAT='<title>[^<]*</title>\|<meta name="description"[^>]*>'
OG="grep -o '<meta property=\"og:[^>]*>'"

place() {  # place <layout variant> <page variant>
  run cp "variants/$1.tsx" app/layout.tsx
  run cp "variants/$2.tsx" "$PAGE"
}
tags() {  # tags <path>: print the title and description tags of a page
  echo "\$ curl -s localhost:$PORT$1 \\"
  echo "> | grep -o '$PAT'"
  curl -s "localhost:$PORT$1" | grep -o "$PAT"
}
serve() { build_quiet; start_next "$PORT"; }

case_base() {
  place layout-plain page-plain
  serve
  tags /catalog/tea-01
}
case_generate() {
  place layout-plain page-generate
  serve
  tags /catalog/tea-01
}
case_template() {
  place layout-template page-generate
  serve
  tags /catalog/tea-01
  tags /
}
case_absolute() {
  place layout-template page-absolute
  serve
  tags /catalog/tea-01
}
case_merge() {
  place layout-template page-absolute
  serve
  show "curl -s localhost:$PORT/ | $OG"
  show "curl -s localhost:$PORT/catalog/tea-01 | $OG"
}
case_unknown() {
  place layout-template page-generate
  serve
  show "curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/catalog/nope"
  tags /catalog/nope
}
bad() {  # bad <page variant>: the build must fail; print from the error line on
  place layout-template "$1"
  local cmd="npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^> Build error/,\$p'"
  cmd="$cmd | fold -s -w 88 | sed 's/ *\$//'"
  echo "\$ npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^> Build error/,\$p' \\"
  echo "> | fold -s -w 88 | sed 's/ *\$//'"
  eval "$cmd"
  echo "exit: $?"
}
case_both() { bad page-both; }
case_client() { bad page-client; }

if [ $# -gt 0 ]; then cases=("$@"); else
  cases=(base generate template absolute merge unknown both client); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
