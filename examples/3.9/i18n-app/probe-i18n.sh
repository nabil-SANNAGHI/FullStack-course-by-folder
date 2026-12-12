#!/usr/bin/env bash
# file: examples/3.9/i18n-app/probe-i18n.sh
# Usage: bash examples/3.9/i18n-app/probe-i18n.sh [case]   (no case: run all cases)
# Cases: params cookies
# Section 3.9.9: the [lang] root-parameter fixture and the cookies() mistake.
# curl only; no browser. The exit trap restores the fixture layout.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3389
LAYOUT='app/[lang]/layout.tsx'
trap 'stop_next; rm -rf server.log build.log .next; cp variants/layout-root-params.tsx "$LAYOUT"' EXIT

reset() { stop_next; rm -rf .next server.log build.log; }
show() { echo "\$ $1"; eval "$1"; }

case_params() {
  echo "\$ cp variants/layout-root-params.tsx 'app/[lang]/layout.tsx'"
  cp variants/layout-root-params.tsx "$LAYOUT"
  build_table
  start_next "$PORT"
  show "curl -s localhost:$PORT/en | grep -o '<html[^>]*>\|<button>[^<]*</button>'"
  show "curl -s localhost:$PORT/ja | grep -o '<html[^>]*>\|<button>[^<]*</button>'"
  show "curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/fr"
  show "curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/"
  show "curl -s -o /dev/null -w '%{http_code}\n' -H 'Accept-Language: ja' localhost:$PORT/en"
}
case_cookies() {
  echo "\$ cp variants/layout-cookies.tsx 'app/[lang]/layout.tsx'"
  cp variants/layout-cookies.tsx "$LAYOUT"
  echo '$ npm run build > build.log 2>&1; echo "exit status: $?"'
  timeout 300 npm run build > build.log 2>&1; echo "exit status: $?"
  show "fold -s -w 88 build.log | sed 's/ *\$//' | sed -n '/^Error: Route/,/^Learn more/p'"
}

if [ $# -gt 0 ]; then cases=("$@"); else cases=(params cookies); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
