#!/usr/bin/env bash
# file: examples/5.5/probe-lab-a-hang.sh
# NOTE (Section 5.5.12): after Lab B the live tree is Lab B's, so this script no longer
# reproduces its saved output; those files are the record of the Lab A tree.
# The Lab A mutants that make a request hang (Section 5.5.11), shown on a running process
# instead of in a test: the exception filter without its `handleError` call, so that a
# refused request is never answered, and `@Res({ passthrough: false })`, so that Nest no
# longer sends the returned value (copied from examples/5.4/probe-lab-a-hang.sh). Each
# runs in a scratch copy of acme-orders: apply (the id comes from mutate.mjs by file,
# class and text), build with `tsc --noCheck`, start the compiled
# process on port 3746, send one request under `timeout -k 2 5 curl` (exit
# 124 means curl was still waiting after 5 s), then ask /health, which needs no filter
# and which a hung request does not block. The server is stopped by its pid (TERM, KILL
# after 2 s). It reads the LIVE tree and edits only the scratch copy. Run from the
# repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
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
  "$real/api-express" "$real/api-contract" "$real/api-nest" "$sc/"
rm -rf "$sc/api-nest/dist"
ln -s "$real/node_modules" "$sc/node_modules"
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
[ "$(code http://127.0.0.1:3746/health)" = 000 ] || { echo "port 3746 is in use"; exit 1; }
gen="node --disable-warning=ExperimentalWarning $root/examples/5.5/mutate.mjs"
ID() { # id of the generated mutant: file suffix, class, text the change starts with
  $gen list "$real" | python3 -c "
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    if m['file'].endswith('$1') and m['cls'] == '$2' and m['from'].startswith('$3'):
        print(m['id']); break"; }
J='content-type: application/json'
body='{"ref":"PO-1","tenantId":"t1","currency":"EUR","lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
try() { # label, then curl arguments: build the scratch copy, start it, ask under timeout
  local label=$1; shift
  (cd "$sc" && rm -rf api-nest/dist && node_modules/.bin/tsc -p api-nest/tsconfig.build.json \
    --noCheck > /dev/null 2>&1)
  env API_TOKEN=a-demo-token-of-20-chars PATH="$PATH" READINESS_GRACE_MS=0 \
    SHUTDOWN_TIMEOUT_MS=1000 TMPDIR="$S/tmp" \
    node "$sc/api-nest/dist/api-nest/bin/serve-nest.mjs" --dir "$S/data" --port 3746 \
    > "$S/log" 2>&1 &
  pid=$!
  for _ in $(seq 1 100); do
    [ "$(code http://127.0.0.1:3746/health)" = 200 ] && break
    sleep 0.05
  done
  status=$(timeout -k 2 5 curl -s -o /dev/null -w '%{http_code}' "$@")
  exitcode=$?
  echo "$label: status ${status:-none} (curl exit $exitcode), /health $(code http://127.0.0.1:3746/health)"
  stop
  rm -rf "$S/data"
}
echo '$ bash examples/5.5/probe-lab-a-hang.sh'
refused=(http://127.0.0.1:3746/orders/PO-1) # no token: the guard refuses, the filter answers
created=(-X POST -H "$J" -H 'authorization: Bearer tok-ana' --data "$body" http://127.0.0.1:3746/orders)
try "unmutated, no token" "${refused[@]}"
try "unmutated, POST with a token" "${created[@]}"
id=$(ID app-exception.filter.mts "statement deleted" "handleError(")
[ "$($gen apply "$real" "$sc" "$id")" = ok ] || echo "filter mutant: not applied"
try "handleError deleted, no token" "${refused[@]}"
cp "$real/api-nest/src/pipeline/app-exception.filter.mts" "$sc/api-nest/src/pipeline/"
id=$(ID orders.controller.mts boolean true)
[ "$($gen apply "$real" "$sc" "$id")" = ok ] || echo "passthrough mutant: not applied"
try "passthrough false, POST with a token" "${created[@]}"
cp "$real/api-nest/src/orders/orders.controller.mts" "$sc/api-nest/src/orders/"
echo "server left: $(pgrep -fc '^[^ ]*node .*serve-nest.mjs')"
echo "port 3746 answers: $(code http://127.0.0.1:3746/health) (000: nothing listens)"
