#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-headers.sh
# Usage: bash examples/3.8/proxy-app/probe-headers.sh [case]   (no case: run all cases)
# Cases: read spoof cookie wrong rewrite nosusp host
# Section 3.8.5: one build per proxy.ts variant, pages and handlers placed by explicit
# cp lines. The read case builds with the route table printed; nosusp builds a page
# that reads headers() outside Suspense and must fail; the other cases send requests.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3285
URL=localhost:$PORT
trap 'stop_next; rm -rf proxy.ts server.log jar .next app/who app/nosusp app/api/tenant app/api/open app/api/host' EXIT

reset() {
  stop_next
  rm -rf proxy.ts server.log jar .next app/who app/nosusp app/api/tenant app/api/open app/api/host
}
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
# showp <command> <filter>: print a long pipeline on two lines, as typed with a backslash
showp() { echo "\$ $1 \\"; echo "> | $2"; eval "$1 | $2"; }

ok_build() {  # build must pass: print the route table
  local cmd="npm run build 2>&1 | sed -n '/^Route (app)/,\$p'"
  echo "\$ $cmd"
  eval "$cmd"
  [ "${PIPESTATUS[0]}" -eq 0 ] || { echo "unexpected build failure" >&2; exit 1; }
}

quiet_then_start() { build_quiet; start_next "$PORT"; }

tenant_files() {
  run cp -r variants/pages/who app/who
  run cp -r variants/api/tenant app/api/tenant
  run cp -r variants/api/tenant app/api/open
  run cp variants/tenant.ts proxy.ts
}

SEEN='grep -o "tenant=[a-z]* seen=[a-z0-9]*" | uniq'

case_read() {
  tenant_files
  ok_build
  start_next "$PORT"
  showp "curl -s -b tenant=acme $URL/who" "$SEEN"
  showp "curl -s $URL/who" "$SEEN"
  show "curl -si -b tenant=acme $URL/who | grep -ic '^x-tenant-id'"
  show "curl -s -b tenant=globex $URL/api/tenant"
  echo
  show "curl -s $URL/api/tenant"
  echo
}

case_spoof() {
  tenant_files
  quiet_then_start
  showp "curl -s -H 'x-tenant-id: globex' -b tenant=acme $URL/who" "$SEEN"
  show "curl -s -H 'x-tenant-id: globex' $URL/api/tenant"
  echo
  show "curl -s -H 'x-tenant-id: globex' $URL/api/open"
  echo
  show "curl -s $URL/api/open"
  echo
}

case_cookie() {
  tenant_files
  quiet_then_start
  local pick='grep -ioE "^set-cookie[^[:cntrl:]]*|tenant=[a-z]+ seen=[a-z0-9]+" | uniq'
  showp "curl -si -c jar $URL/who" "$pick"
  showp "curl -si -b jar -c jar $URL/who" "$pick"
}

case_wrong() {
  run cp -r variants/pages/who app/who
  run cp variants/wrong.ts proxy.ts
  quiet_then_start
  show "curl -si -b tenant=acme $URL/who | grep -i '^x-tenant-id'"
  showp "curl -s -b tenant=acme $URL/who" "$SEEN"
}

case_rewrite() {
  run cp -r variants/pages/who app/who
  run cp variants/rewrite.ts proxy.ts
  quiet_then_start
  showp "curl -s -b tenant=acme $URL/lost" "$SEEN"
  showp "curl -s -b tenant=acme $URL/kept" "$SEEN"
}

case_nosusp() {
  run cp -r variants/pages/nosusp app/nosusp
  run cp variants/tenant.ts proxy.ts
  local cmd="npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g'"
  cmd="$cmd | sed -n '/^Error: Route/,/^Learn more/p' | fold -s -w 90 | sed 's/ *\$//'"
  echo "\$ npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' \\"
  echo "> | sed -n '/^Error: Route/,/^Learn more/p' | fold -s -w 90 | sed 's/ *\$//'"
  eval "$cmd"
  local status
  npm run build >/dev/null 2>&1
  status=$?
  echo "build exit status: $status"
  [ "$status" -ne 0 ] || { echo "unexpected: build passed" >&2; exit 1; }
}

case_host() {
  run cp -r variants/api/host app/api/host
  run cp variants/host.ts proxy.ts
  quiet_then_start
  show "curl -s $URL/api/host"
  echo
  show "curl -s acme.$URL/api/host"
  echo
}

all="read spoof cookie wrong rewrite nosusp host"
for c in ${1:-$all}; do
  reset
  echo "\$ bash examples/3.8/proxy-app/probe-headers.sh $c"
  "case_$c"
done
reset
