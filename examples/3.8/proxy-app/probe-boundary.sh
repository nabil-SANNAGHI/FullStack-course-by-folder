#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-boundary.sh
# Usage: bash examples/3.8/proxy-app/probe-boundary.sh [case]   (no case: all cases)
# Cases: bypass fixed
# Section 3.8.9: a Server Action guarded only by a proxy prefix check, posted to a
# second page that imports it; then the same action with its own check. Port 3289.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3289
URL=localhost:$PORT
trap 'stop_next; rm -rf proxy.ts server.log action.log action-id.txt .next "app/(backoffice)"' EXIT

reset() {
  stop_next
  rm -rf proxy.ts server.log action.log action-id.txt .next "app/(backoffice)"
}
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
# post <path> [curl args]: a bare POST that carries only the Action ID header and an
# empty argument list, as a browser form would send for an action without arguments.
post() {
  local path=$1; shift
  local typed="curl -si -X POST -H \"Next-Action: \$ID\" -d '[]' \\
    -H 'Content-Type: text/plain;charset=UTF-8' \\
    ${*:+$* }$URL$path"
  echo "\$ $typed \\"
  echo "> | grep -E '^(HTTP|location)'"
  curl -si -X POST -H "Next-Action: $ID" -d '[]' \
    -H 'Content-Type: text/plain;charset=UTF-8' "$@" "$URL$path" |
    grep -E '^(HTTP|location)'
}

# The Action ID is a build detail (Section 3.6.2): read it from the build output.
find_id() {
  show "ID=\$(jq -r '.node | keys[0]' .next/server/server-reference-manifest.json)"
}

case_bypass() {
  run cp variants/prefix-guard.ts proxy.ts
  show 'cp -r variants/pages/gated "app/(backoffice)"'
  show 'cp -r variants/pages/unsafe/. "app/(backoffice)"'
  build_quiet
  find_id
  start_next "$PORT"
  post /backoffice/danger
  show "cat action.log 2>/dev/null || echo '(no action.log)'"
  post /staff/orders
  show "cat action.log"
}

case_fixed() {
  run cp variants/prefix-guard.ts proxy.ts
  show 'cp -r variants/pages/gated "app/(backoffice)"'
  show 'cp -r variants/pages/unsafe/. "app/(backoffice)"'
  show 'cp variants/pages/safe/actions.ts "app/(backoffice)/actions.ts"'
  build_quiet
  find_id
  start_next "$PORT"
  local log="cat action.log 2>/dev/null || echo '(no action.log)'"
  post /staff/orders
  post /staff/orders -b session=anything
  post /staff/orders -b session=tok-bo
  show "grep -o 'refused [0-9]*' server.log"
  show "$log"
  post /staff/orders -b session=tok-ana
  show "$log"
}

all="bypass fixed"
for c in ${1:-$all}; do
  reset
  echo "\$ bash examples/3.8/proxy-app/probe-boundary.sh $c"
  "case_$c"
done
reset
