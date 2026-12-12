#!/usr/bin/env bash
# file: examples/3.9/font-app/probe-font.sh
# Usage: bash examples/3.9/font-app/probe-font.sh [case]   (no case: run all cases)
# Cases: google dead local
# Section 3.9.8: what next/font/google and next/font/local build. curl only; no
# browser. The google case needs network at build (fonts.googleapis.com); the dead
# case points the proxy at a port nothing listens on. The exit trap restores the
# fixture layout.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3388
trap 'stop_next; rm -rf server.log build.log .next; cp variants/layout-google.tsx app/layout.tsx' EXIT

reset() { stop_next; rm -rf .next server.log build.log; }
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
timed_build() {  # print the route table and the build time
  local t0 t1
  t0=$(date +%s.%N); build_table; t1=$(date +%s.%N)
  awk -v a="$t0" -v b="$t1" 'BEGIN { printf "build seconds: %.1f\n", b - a }'
}
inspect() {  # the checks shared by the google and local cases
  show "ls .next/static/media | wc -l"
  show "stat -c '%s %n' .next/static/media/*"
  show "css=\$(ls .next/static/chunks/*.css)"
  css=$(ls .next/static/chunks/*.css)
  show "grep -o '@font-face' \$css | wc -l"
  show "grep -o 'font-display:[a-z]*' \$css | sort | uniq -c"
  show "grep -c 'gstatic' \$css"
  show "grep -o 'unicode-range' \$css | wc -l"
  show "grep -o '@font-face{[^}]*-s\.p\.[^}]*}' \$css | tr ';' '\n' | grep -v unicode"
  show "grep -o '@font-face{[^}]*Fallback[^}]*}' \$css | tr ';' '\n'"
  show "grep -o '[A-Za-z0-9_]*className{[^}]*}' \$css"
  start_next "$PORT"
  show "curl -s localhost:$PORT/ | grep -o '<html[^>]*>'"
  show "curl -s localhost:$PORT/ | grep -c 'rel=\"preload\" as=\"font\"'"
  show "curl -sI localhost:$PORT/ | grep -i '^link:' | tr ';' '\n'"
  font=$(ls .next/static/media/*-s.p.*.woff2)
  show "font=\$(basename \$(ls .next/static/media/*-s.p.*.woff2))"
  show "curl -sI localhost:$PORT/_next/static/media/\$font | grep -i -E '^(HTTP|cache|content)'"
}

case_google() {
  run cp variants/layout-google.tsx app/layout.tsx
  timed_build
  inspect
}
case_dead() {
  run cp variants/layout-google.tsx app/layout.tsx
  echo '$ HTTPS_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9 \'
  echo '    npm run build > build.log 2>&1; echo "exit status: $?"'
  HTTPS_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9 \
    timeout 120 npm run build > build.log 2>&1; echo "exit status: $?"
  show "fold -s -w 88 build.log | sed 's/ *$//'"
}
case_local() {
  run cp variants/layout-local.tsx app/layout.tsx
  echo '$ export HTTPS_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9'
  export HTTPS_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9
  echo '$ npm run build'
  timed_build
  echo '$ unset HTTPS_PROXY https_proxy'
  unset HTTPS_PROXY https_proxy
  inspect
}

if [ $# -gt 0 ]; then cases=("$@"); else cases=(google dead local); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
