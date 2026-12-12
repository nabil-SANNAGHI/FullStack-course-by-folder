#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-directives.sh
# Usage: bash examples/3.8/proxy-app/probe-directives.sh [case]   (no case: all cases)
# Cases: route proxy
# Section 3.8.7: /api/hit is a counting handler; the proxy variant calls a "use cache"
# function, an inline "use server" function and two fetch calls on every request.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3287
URL=localhost:$PORT
FILES="proxy.ts build.log server.log .next app/api/hit app/api/hit-plain"
trap 'stop_next; rm -rf $FILES' EXIT

reset() {
  stop_next
  rm -rf $FILES
}
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
table() {  # build, print the route table, stop if the build fails
  local cmd="npm run build 2>&1 | sed -n '/^Route (app)/,\$p'"
  echo "\$ $cmd"
  eval "$cmd"
  [ "${PIPESTATUS[0]}" -eq 0 ] || { echo "unexpected build failure" >&2; exit 1; }
}

case_route() {
  run cp -r variants/api/hit app/api/hit
  run cp -r variants/api/hit-plain app/api/hit-plain
  table
  start_next "$PORT"
  show "curl -s $URL/api/hit-plain; echo; curl -s $URL/api/hit-plain; echo"
  show "curl -s $URL/api/hit; echo; curl -s $URL/api/hit; echo"
}

case_proxy() {
  run cp -r variants/api/hit app/api/hit
  run cp variants/directives.ts proxy.ts
  table
  echo '$ npm run build > build.log 2>&1; echo "exit $?"'
  npm run build > build.log 2>&1; echo "exit $?"
  show 'grep -ciE "warn|error" build.log'
  show "grep -E '\"(node|edge)\"' .next/server/server-reference-manifest.json"
  start_next "$PORT"
  show "bash count-routes.sh $URL/catalog"
  show "curl -s '$URL/api/hit?via=force'; echo"
}

all="route proxy"
for c in ${1:-$all}; do
  reset
  echo "\$ bash examples/3.8/proxy-app/probe-directives.sh $c"
  "case_$c"
done
reset
