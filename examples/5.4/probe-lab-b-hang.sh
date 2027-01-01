#!/usr/bin/env bash
# file: examples/5.4/probe-lab-b-hang.sh
# The one Lab B mutant that hung (Section 5.4.12) on a running process instead of in a
# test: the generated `true` to `false` on `@Res({ passthrough: true })` of the Lab B
# controller (Nest no longer sends the returned value), the same change as in Lab A. It
# runs in a scratch copy of acme-orders: apply (the id comes from mutate.mjs, by the
# source line that holds `passthrough`), build with `tsc --noCheck`, start the compiled
# process on port 3730, POST one order under `timeout -k 2 5 curl` (exit 124 means curl
# was still waiting after 5 s; the -k kill would show as 137), then ask /health, which a
# hung request does not block. The server is stopped by its pid (TERM, KILL after 2 s).
# It reads the LIVE tree and edits only the scratch copy. Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
export MUTATE_FILES="api-nest/src/orders/orders.controller.mts"
gen="node --disable-warning=ExperimentalWarning $root/examples/5.4/mutate.mjs"
S=$(mktemp -d)
sc=$S/acme-orders
mkdir "$sc" "$S/tmp"
pid=""
stop() {
  [ -n "$pid" ] || return 0
  kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
  kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  { wait "$pid"; } 2>/dev/null
  pid=""
}
trap 'stop; rm -rf "$S"' EXIT
cp -a "$real/package.json" "$real/tsconfig.json" "$real/src" "$real/server" \
  "$real/api-express" "$real/api-nest" "$real/api-contract" "$sc/"
rm -rf "$sc/api-nest/dist"
ln -s "$real/node_modules" "$sc/node_modules"
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
[ "$(code http://127.0.0.1:3730/health)" = 000 ] || { echo "port 3730 is in use"; exit 1; }
ID() { $gen list "$real" | python3 -c "
import json, sys
src = open('$real/api-nest/src/orders/orders.controller.mts').read().split('\n')
for l in sys.stdin:
    m = json.loads(l)
    if m['cls'] == 'boolean' and 'passthrough' in src[m['line'] - 1]:
        print(m['id']); break"; }
body='{"ref":"PO-1","tenantId":"t1","currency":"EUR","lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
try() { # label: build the scratch copy, start it, POST under timeout, ask /health
  (cd "$sc" && rm -rf api-nest/dist && node_modules/.bin/tsc -p api-nest/tsconfig.build.json \
    --noCheck > /dev/null 2>&1)
  env API_TOKEN=a-demo-token-of-20-chars PATH="$PATH" READINESS_GRACE_MS=0 \
    SHUTDOWN_TIMEOUT_MS=1000 TMPDIR="$S/tmp" \
    node "$sc/api-nest/dist/api-nest/bin/serve-nest.mjs" --dir "$S/data" --port 3730 \
    > "$S/log" 2>&1 &
  pid=$!
  for _ in $(seq 1 100); do
    [ "$(code http://127.0.0.1:3730/health)" = 200 ] && break
    sleep 0.05
  done
  status=$(timeout -k 2 5 curl -s -o /dev/null -w '%{http_code}' -X POST \
    -H 'content-type: application/json' --data "$body" http://127.0.0.1:3730/orders)
  exitcode=$?
  echo "$1: POST status ${status:-none} (curl exit $exitcode), /health $(code http://127.0.0.1:3730/health)"
  stop
  rm -rf "$S/data"
}
echo '$ bash examples/5.4/probe-lab-b-hang.sh'
try "unmutated"
id=$(ID)
[ "$($gen apply "$real" "$sc" "$id")" = ok ] || { echo "passthrough: not applied"; exit 1; }
try "passthrough mutant"
cp "$real/api-nest/src/orders/orders.controller.mts" "$sc/api-nest/src/orders/"
echo "server left: $(pgrep -fc '^[^ ]*node .*serve-nest.mjs')"
echo "port 3730 answers: $(code http://127.0.0.1:3730/health) (000: nothing listens)"
