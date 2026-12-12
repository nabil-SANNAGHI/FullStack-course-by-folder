#!/usr/bin/env bash
# file: examples/3.8/exercises/ex-gap/probe-gap.sh
# Usage: [SECURE=1] bash examples/3.8/exercises/ex-gap/probe-gap.sh \
#   [proxy-file [actions-file]]
# Defaults: ex-gap/proxy.ts and ex-gap/actions.ts (the starters). Port 3293.
# Section 3.8.13: build proxy-app with your proxy file and your action file, then POST
# every Action ID to every page that imports it. Without SECURE the POST carries no
# cookie; with SECURE=1 it carries `session=tok-bo`, a signed-in shopper that passes
# Proxy's shape check. Exit status 1 when the action ran, 0 when it never did.
set -u
set -o pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
FILE="$(realpath "${1:-$HERE/proxy.ts}")"
ACTIONS="$(realpath "${2:-$HERE/actions.ts}")"
COOKIE=()
if [ "${SECURE:-0}" = 1 ]; then COOKIE=(-b session=tok-bo); fi
cd "$HERE/../../proxy-app"
source ../probe-lib.sh
PORT=3293
CLEAN='proxy.ts server.log action.log .next "app/(backoffice)"'
trap 'stop_next; eval "rm -rf $CLEAN"' EXIT
eval "rm -rf $CLEAN"

cp -r variants/pages/unsafe/. "app/(backoffice)"
cp "$ACTIONS" "app/(backoffice)/actions.ts"
cp "$FILE" proxy.ts
build_quiet
start_next "$PORT"

MANIFEST=.next/server/server-reference-manifest.json
PAGES='.node | to_entries[] | .key as $id | .value.workers | keys[] | "\($id) \(.)"'
jq -r "$PAGES" "$MANIFEST" | while read -r id worker; do
  path=$(echo "/$worker" | sed -E 's#\([^)]*\)/##g; s#^/app##; s#/page$##')
  code=$(curl -s -o /dev/null -w '%{http_code}' "${COOKIE[@]}" -X POST \
    -H "Next-Action: $id" -H 'Content-Type: text/plain;charset=UTF-8' -d '[]' \
    "localhost:$PORT$path")
  echo "POST $path -> $code"
done
if [ -s action.log ]; then echo "action ran: $(wc -l < action.log) time(s)"; exit 1; fi
echo "action ran: 0 time(s)"
