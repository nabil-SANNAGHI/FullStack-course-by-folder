#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-clinic.sh
# Usage: bash examples/3.8/proxy-app/probe-clinic.sh [case]   (no case: all cases)
# Cases: gap loop lost cost ignored
# Section 3.8.12: five common Proxy mistakes, each run broken and then fixed, with the
# variant placed by an explicit cp line. Port 3291. The bypass is Section 3.8.9's
# probe-boundary.sh and is not repeated here.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3291
URL=localhost:$PORT
trap 'stop_next; rm -rf proxy.ts src/proxy.ts server.log .next app/backoffice app/who' EXIT

reset() {
  stop_next
  rm -rf proxy.ts src/proxy.ts server.log .next app/backoffice app/who
}
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }

case_gap() {
  run cp -r variants/pages/backoffice app/backoffice
  run cp variants/gap.ts proxy.ts
  build_quiet
  start_next "$PORT"
  local path
  for path in /backoffice /backoffice/publish; do
    show "curl -si $URL$path | grep -iE '^(HTTP|location)'"
  done
  stop_next
  run cp variants/auth.ts proxy.ts
  build_quiet
  start_next "$PORT"
  for path in /backoffice /backoffice/publish; do
    show "curl -si $URL$path | grep -iE '^(HTTP|location)'"
  done
}

case_loop() {
  local fmt='%{http_code} %{num_redirects}\n'
  follow() {
    echo "\$ curl -sL --max-redirs 6 -o /dev/null -w '$fmt' \\"
    echo "> $URL/catalog; echo \"exit: \$?\""
    curl -sL --max-redirs 6 -o /dev/null -w "$fmt" "$URL/catalog"
    echo "exit: $?"
  }
  run cp variants/loop.ts proxy.ts
  build_quiet
  start_next "$PORT"
  follow
  stop_next
  run cp variants/auth-all.ts proxy.ts
  build_quiet
  start_next "$PORT"
  follow
}

case_lost() {
  run cp -r variants/pages/who app/who
  run cp variants/rewrite.ts proxy.ts
  build_quiet
  start_next "$PORT"
  local seen='grep -o "tenant=[a-z]* seen=[a-z0-9]*" | uniq'
  local p
  for p in lost kept; do
    echo "\$ curl -s -b tenant=acme $URL/$p \\"
    echo "> | $seen"
    curl -s -b tenant=acme "$URL/$p" | grep -o "tenant=[a-z]* seen=[a-z0-9]*" | uniq
  done
}

case_cost() {
  run cp variants/slow.ts proxy.ts
  build_quiet
  start_next "$PORT"
  show "bash time-routes.sh $URL/catalog 3"
  show "bash time-routes.sh $URL/api/health 3"
  stop_next
  run cp variants/auth.ts proxy.ts
  build_quiet
  start_next "$PORT"
  show "bash time-routes.sh $URL/catalog 3"
}

case_ignored() {
  run cp variants/log.ts src/proxy.ts
  show "npm run build 2>&1 | sed -n '/^Route (app)/,\$p' | grep -E 'Proxy|catalog'"
  run mv src/proxy.ts proxy.ts
  show "npm run build 2>&1 | sed -n '/^Route (app)/,\$p' | grep -E 'Proxy|catalog'"
}

all="gap loop lost cost ignored"
for c in ${1:-$all}; do
  reset
  echo "\$ bash examples/3.8/proxy-app/probe-clinic.sh $c"
  "case_$c"
done
reset
