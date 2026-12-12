#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-answers.sh
# Usage: bash examples/3.8/proxy-app/probe-answers.sh [case]   (no case: run all cases)
# Cases: rewrite redirect guard respond loop browser browser-loop
# Usage for the browser cases: PLAYWRIGHT_DIR=<playwright install> bash probe-answers.sh browser
# Section 3.8.4: one build of variants/answers.ts (loop.ts for the loop case), pages
# placed by explicit cp lines. The browser case needs Chrome and PLAYWRIGHT_DIR.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3283
trap 'stop_next; rm -rf proxy.ts proxy.log handler.log server.log .next app/backoffice app/api/echo' EXIT

reset() {
  stop_next
  rm -rf .next proxy.ts proxy.log handler.log server.log app/backoffice app/api/echo
}
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }

setup() {  # setup <variant>: place pages and the variant, build, start
  run cp -r variants/pages/backoffice app/backoffice
  run cp -r variants/api/echo app/api/echo
  run cp "variants/$1.ts" proxy.ts
  build_quiet
  start_next "$PORT"
}

case_rewrite() {
  setup answers
  show 'curl -si localhost:3283/old-products | grep -iE "^(HTTP|location)"'
  show 'curl -s localhost:3283/old-products | grep -o "<h1>[^<]*</h1>"'
  show 'curl -sL -o /dev/null -w "%{http_code} %{url_effective}\n" localhost:3283/old-products'
}

case_redirect() {
  setup answers
  show 'curl -si localhost:3283/go | grep -iE "^(HTTP|location)"'
  show 'curl -si localhost:3283/go-302 | grep -iE "^(HTTP|location)"'
  show 'curl -si -X POST localhost:3283/go | grep -iE "^(HTTP|location)"'
  show 'curl -sL -o /dev/null -w "%{http_code} %{url_effective}\n" localhost:3283/go'
}

case_guard() {
  setup answers
  show 'curl -si localhost:3283/backoffice | grep -iE "^(HTTP|location)"'
  show 'curl -si -b session=x localhost:3283/backoffice | grep -iE "^(HTTP|location)"'
  show 'curl -sL -o /dev/null -w "%{http_code} %{url_effective}\n" localhost:3283/backoffice'
}

case_respond() {
  setup answers
  show 'curl -si -X POST localhost:3283/api/echo | grep -E "^(HTTP|\{)"'
  show 'curl -si -X POST -H "Idempotency-Key: k1" localhost:3283/api/echo | grep -E "^(HTTP|\{)"'
  sleep 0.2
  echo '$ cat handler.log'
  cat handler.log
}

case_loop() {
  setup loop
  show 'curl -sSL --max-redirs 6 -o /dev/null localhost:3283/backoffice; echo rc=$?'
  show 'curl -sSL --max-redirs 6 -o /dev/null -b session=x localhost:3283/backoffice; echo rc=$?'
}

case_browser() {
  setup answers
  show 'node browser-urls.mjs 3283 /old-products /go /backoffice'
}

case_browser_loop() {
  setup loop
  show 'node browser-urls.mjs 3283 /backoffice'
}

all="rewrite redirect guard respond loop"
for c in ${1:-$all}; do
  reset
  echo "\$ bash examples/3.8/proxy-app/probe-answers.sh $c"
  "case_${c//-/_}"
done
reset
