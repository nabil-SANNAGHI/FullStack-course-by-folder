#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-proxy.sh
# Usage: bash examples/3.8/proxy-app/probe-proxy.sh
# Usage: bash examples/3.8/proxy-app/probe-proxy.sh [case]   (no case: run all cases)
# Cases: log legacy both wrong-name default typed src edge nodejs
# Section 3.8.2: one build per proxy.ts variant, with the file placed by an explicit cp
# line. Failing builds print from "Build error occurred" on; other builds print the
# warning (if any) and the route table. Progress and timing lines are left out.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3281
trap 'stop_next; rm -rf middleware.ts proxy.ts src/proxy.ts proxy.log server.log .next' EXIT

reset() { stop_next; rm -rf .next middleware.ts proxy.ts src/proxy.ts proxy.log server.log; }

ok_build() {  # build must pass: print the warning block (if any) and the route table
  local cmd="npm run build 2>&1 | sed -n '/^⚠/,/Learn more/p;/^Route (app)/,\$p'"
  echo "\$ $cmd"
  eval "$cmd"
  [ "$?" -eq 0 ] || { echo "unexpected build failure" >&2; exit 1; }
}

bad_build() {  # build must fail: print everything from the error line, then the status
  local cmd="npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^> Build error/,\$p'"
  cmd="$cmd | fold -s -w 88 | sed 's/ *\$//'"
  echo "\$ npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^> Build error/,\$p' \\"
  echo "> | fold -s -w 88 | sed 's/ *\$//'"
  eval "$cmd"
  local status=$?
  echo "exit: $status"
  [ "$status" -ne 0 ] || { echo "unexpected build success" >&2; exit 1; }
}

run() { echo "\$ $*"; "$@"; }


case_log() {
  run cp variants/log.ts proxy.ts
  ok_build
  echo '$ ls proxy.log'
  ls proxy.log 2>&1
  start_next "$PORT"
  echo '$ rm proxy.log   # the first line came from the probe start-up poll of /'
  rm proxy.log
  echo '$ for p in / /catalog /api/health /nope'
  echo '> do curl -so /dev/null -w "%{http_code} $p\n" localhost:3281$p; done'
  for p in / /catalog /api/health /nope; do
    curl -so /dev/null -w "%{http_code} $p\n" "localhost:$PORT$p"
  done
  echo '$ cat proxy.log'
  cat proxy.log
}
case_legacy() { run cp variants/legacy.ts middleware.ts; ok_build; }
case_both() {
  run cp variants/log.ts proxy.ts
  run cp variants/legacy.ts middleware.ts
  bad_build
}
case_wrong_name() { run cp variants/legacy.ts proxy.ts; bad_build; }
case_default() { run cp variants/default-export.ts proxy.ts; ok_build; }
case_typed() { run cp variants/typed.ts proxy.ts; ok_build; }
case_src() {
  run mkdir -p src
  run cp variants/log.ts src/proxy.ts
  ok_build
  start_next "$PORT"
  echo '$ curl -s -o /dev/null -w "%{http_code}\n" localhost:3281/catalog'
  curl -s -o /dev/null -w "%{http_code}\n" "localhost:$PORT/catalog"
  echo '$ ls proxy.log'
  ls proxy.log 2>&1
}
case_edge() { run cp variants/runtime-edge.ts proxy.ts; bad_build; }
case_nodejs() { run cp variants/runtime-nodejs.ts proxy.ts; bad_build; }

all="log legacy both wrong-name default typed src edge nodejs"
for c in ${1:-$all}; do
  reset
  [ -z "${1:-}" ] && echo "\$ bash examples/3.8/proxy-app/probe-proxy.sh $c"
  "case_${c//-/_}"
done
reset
