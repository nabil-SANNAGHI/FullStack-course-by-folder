#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-auth.sh
# Usage: bash examples/3.8/proxy-app/probe-auth.sh [case]   (no case: all cases)
# Cases: test optimistic layout everything
# Section 3.8.8: the pure helpers in src/auth, the optimistic check in proxy.ts, the
# layout-only gate, and a guard on every path. Port 3288.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3288
URL=localhost:$PORT
trap 'stop_next; rm -rf proxy.ts server.log page.txt .next "app/(backoffice)"' EXIT

reset() {
  stop_next
  rm -rf proxy.ts server.log page.txt .next "app/(backoffice)"
}
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }

case_test() {
  show "node --test src/auth/auth.test.mts"
}

case_optimistic() {
  show 'cp -r variants/pages/gated "app/(backoffice)"'
  run cp variants/auth.ts proxy.ts
  build_quiet
  start_next "$PORT"
  show "curl -si $URL/backoffice | grep -iE '^(HTTP|location)'"
  show "curl -si -b session=tok-ana $URL/backoffice | grep -iE '^(HTTP|location)'"
  show "curl -si -b session=anything $URL/backoffice | grep -iE '^(HTTP|location)'"
  show "curl -si -b 'session=two words' $URL/backoffice | grep -iE '^(HTTP|location)'"
}

case_layout() {
  show 'cp -r variants/pages/gated "app/(backoffice)"'
  build_quiet
  start_next "$PORT"
  show "curl -si $URL/backoffice > page.txt"
  show "grep -iE '^(HTTP|location)' page.txt"
  show "grep -o 'http-equiv=\"refresh\"[^>]*' page.txt"
  show "grep -c 'secret-total 4242' page.txt"
  show "grep -c BACKOFFICE-PAGE-RAN server.log"
  stop_next
  run cp variants/auth.ts proxy.ts
  build_quiet
  rm -f page.txt
  start_next "$PORT"
  show "curl -si $URL/backoffice > page.txt"
  show "grep -iE '^(HTTP|location)' page.txt"
  show "grep -c 'secret-total 4242' page.txt"
  show "grep -c BACKOFFICE-PAGE-RAN server.log"
}

case_everything() {
  run cp variants/auth-all.ts proxy.ts
  build_quiet
  start_next "$PORT"
  show "curl -sL --max-redirs 6 -o /dev/null \\
    -w '%{http_code} %{url_effective}\n' $URL/catalog"
  show "curl -sL --max-redirs 6 -o /dev/null \\
    -w '%{http_code} %{url_effective}\n' $URL/sign-in"
  show "curl -sL --max-redirs 6 -o /dev/null -w '%{http_code}\n' \\
    -b session=tok-ana $URL/catalog"
}

all="test optimistic layout everything"
for c in ${1:-$all}; do
  reset
  echo "\$ bash examples/3.8/proxy-app/probe-auth.sh $c"
  "case_$c"
done
reset
