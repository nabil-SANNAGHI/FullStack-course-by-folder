#!/usr/bin/env bash
# file: examples/3.8/exercises/ex-gap/probe-gap.sh
# Usage: bash examples/3.8/exercises/ex-gap/probe-gap.sh [proxy-file]
# Default file: examples/3.8/exercises/ex-gap/proxy.ts (the starter). Port 3293.
# Section 3.8.13: build proxy-app with the unsafe action of Section 3.8.9 and your
# proxy file, then POST every Action ID, without a cookie, to every page that imports
# it. Exit status 1 when the action ran, 0 when it never did.
set -u
set -o pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
FILE="$(realpath "${1:-$HERE/proxy.ts}")"
cd "$HERE/../../proxy-app"
source ../probe-lib.sh
PORT=3293
CLEAN='proxy.ts server.log action.log .next "app/(backoffice)"'
trap 'stop_next; eval "rm -rf $CLEAN"' EXIT
eval "rm -rf $CLEAN"

cp -r variants/pages/unsafe/. "app/(backoffice)"
cp "$FILE" proxy.ts
build_quiet
start_next "$PORT"

MANIFEST=.next/server/server-reference-manifest.json
PAGES='.node | to_entries[] | .key as $id | .value.workers | keys[] | "\($id) \(.)"'
jq -r "$PAGES" "$MANIFEST" | while read -r id worker; do
  path=$(echo "/$worker" | sed -E 's#\([^)]*\)/##g; s#^/app##; s#/page$##')
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Next-Action: $id" \
    -H 'Content-Type: text/plain;charset=UTF-8' -d '[]' "localhost:$PORT$path")
  echo "POST $path -> $code"
done
if [ -s action.log ]; then echo "action ran: $(wc -l < action.log) time(s)"; exit 1; fi
echo "action ran: 0 time(s)"
