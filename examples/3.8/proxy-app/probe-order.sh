#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-order.sh
# Usage: bash examples/3.8/proxy-app/probe-order.sh [case]   (no case: run all cases)
# Cases: order prefetch action cost
# The prefetch and action cases need Chrome: PLAYWRIGHT_DIR=<playwright install>.
# Section 3.8.6: one build per case, files placed by explicit cp lines.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3286
URL=localhost:$PORT
FILES="proxy.ts proxy.log action.log action-id.txt server.log .next app/links app/note"
cp next.config.ts next-config.orig
restore() { cp next-config.orig next.config.ts; rm -f next-config.orig; }
trap 'stop_next; rm -rf $FILES; restore' EXIT

reset() {
  stop_next
  rm -rf $FILES
  cp next-config.orig next.config.ts
}
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
# showp <command> <filter>: print a long pipeline on two lines, as typed with a backslash
showp() { echo "\$ $1 \\"; echo "> | $2"; eval "$1 | $2"; }

case_order() {
  run cp variants/next-config-order.ts next.config.ts
  run cp variants/order.ts proxy.ts
  build_quiet
  start_next "$PORT"
  local pick='grep -iE "^(HTTP|location)"'
  show "curl -si $URL/go | $pick"
  show "curl -s $URL/b4 | grep -o '<h1>[^<]*</h1>'"
  show "curl -s $URL/af | grep -o '<h1>[^<]*</h1>'"
  show "cat proxy.log"
  show "grep -c '^GET /go$' proxy.log"
}

case_prefetch() {
  run cp -r variants/pages/links app/links
  run cp -r variants/pages/note app/note
  run cp variants/watch.ts proxy.ts
  build_quiet
  start_next "$PORT"
  show "node browser-watch.mjs $PORT prefetch"
  show "sort proxy.log | uniq -c"
}

case_action() {
  run cp -r variants/pages/note app/note
  run cp variants/watch.ts proxy.ts
  build_quiet
  start_next "$PORT"
  show "node browser-watch.mjs $PORT action"
  show "cat proxy.log"
  show "cat action.log"
  showp "curl -si -X POST -H \"Next-Action: \$(cat action-id.txt)\" $URL/note" \
    "grep -iE '^(HTTP|location)'"
  show "cat action.log"
}

case_cost() {
  run cp variants/slow.ts proxy.ts
  build_quiet
  start_next "$PORT"
  show "curl -si $URL/catalog | grep -iE '^(HTTP|x-nextjs-cache|cache-control)'"
  show "curl -si $URL/api/health | grep -iE '^(HTTP|x-nextjs-cache|cache-control)'"
  show "bash time-routes.sh $URL/catalog"
  show "bash time-routes.sh $URL/api/health"
}

all="order prefetch action cost"
for c in ${1:-$all}; do
  reset
  echo "\$ bash examples/3.8/proxy-app/probe-order.sh $c"
  "case_$c"
done
reset
