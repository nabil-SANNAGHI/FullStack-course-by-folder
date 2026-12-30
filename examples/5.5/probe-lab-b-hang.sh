#!/usr/bin/env bash
# file: examples/5.5/probe-lab-b-hang.sh
# The Lab B mutants that hang (Section 5.5.12), shown outside the mutant script. Three of
# the four lose an `await` in an auth case of the shared suite (`const url = await
# api(t)` becomes `const url = api(t)`): the case then talks to a promise, never
# reaches `t.after`, and the server that `api` started is never closed, so the runner has
# nothing that ends it. The fourth is Lab A's `@Res({ passthrough: false })` on the
# create route. Each runs in a scratch copy of acme-orders: apply (the id comes from
# mutate.mjs by file, class and line), build with `tsc --noCheck`, run the compiled
# contract test under `timeout -k 2 70` and print its exit code (124: still running at
# the limit; 137 would mean the kill was needed) and the line of the case that was
# waiting. The passthrough mutant is also shown on a real process on port 3746, as in
# Lab A. It reads the LIVE tree and edits only the scratch copy. Run from the repository
# root.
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
export TMPDIR=$S/tmp
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
[ "$(code http://127.0.0.1:3746/health)" = 000 ] || { echo "port 3746 is in use"; exit 1; }
export MUTATE_FILES="api-nest/src/orders/orders.controller.mts \
api-contract/order-api.suite.mts"
first=$(grep -n 'if (features.auth)' "$real/api-contract/order-api.suite.mts" | cut -d: -f1)
export MUTATE_MIN_LINE="{\"api-contract/order-api.suite.mts\": $first}"
export MUTATE_SKIP_IN='{"api-contract/order-api.suite.mts": ["statement deleted"]}'
gen="node --disable-warning=ExperimentalWarning $root/examples/5.5/mutate.mjs"
ID() { # id of the generated mutant: file suffix, class, first line of the change
  $gen list "$real" | python3 -c "
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    if m['file'].endswith('$1') and m['cls'] == '$2' and m['line'] == $3:
        print(m['id']); break"; }
build() {
  (cd "$sc" && rm -rf api-nest/dist && node_modules/.bin/tsc -p api-nest/tsconfig.build.json \
    --noCheck > /dev/null 2>&1)
}
D=api-nest/dist/api-nest/test
echo '$ bash examples/5.5/probe-lab-b-hang.sh'
for line in 304 315 327; do
  id=$(ID order-api.suite.mts await $line)
  [ "$($gen apply "$real" "$sc" "$id")" = ok ] || echo "suite mutant: not applied"
  build
  text=$(sed -n "${line}p" "$sc/api-contract/order-api.suite.mts" | sed 's/^ *//')
  (cd "$sc" && timeout -k 2 70 node --test $D/contract.test.mjs > "$S/out.txt" 2>&1)
  echo "suite line $line (\`$text\`): exit $?, tests reported before the limit:" \
    "$(grep -cE '^(✔|✖)' "$S/out.txt")"
  cp "$real/api-contract/order-api.suite.mts" "$sc/api-contract/order-api.suite.mts"
done
echo "leftover servers of the suite after the kill: $(pgrep -fc "$sc/api-nest/dist")"
id=$(ID orders.controller.mts boolean 32)
[ "$($gen apply "$real" "$sc" "$id")" = ok ] || echo "passthrough mutant: not applied"
build
env API_TOKEN=a-demo-token-of-20-chars PATH="$PATH" READINESS_GRACE_MS=0 \
  SHUTDOWN_TIMEOUT_MS=1000 TMPDIR="$S/tmp" \
  node "$sc/api-nest/dist/api-nest/bin/serve-nest.mjs" --dir "$S/data" --port 3746 \
  > "$S/log" 2>&1 &
pid=$!
for _ in $(seq 1 100); do
  [ "$(code http://127.0.0.1:3746/health)" = 200 ] && break
  sleep 0.05
done
body='{"ref":"PO-1","tenantId":"t1","currency":"EUR","lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
status=$(timeout -k 2 5 curl -s -o /dev/null -w '%{http_code}' -X POST \
  -H 'content-type: application/json' -H 'authorization: Bearer tok-ana' \
  --data "$body" http://127.0.0.1:3746/orders)
echo "passthrough false, POST with a token: status ${status:-none} (curl exit $?)," \
  "/health $(code http://127.0.0.1:3746/health)"
stop
echo "server left: $(pgrep -fc '^[^ ]*node .*serve-nest.mjs')"
echo "port 3746 answers: $(code http://127.0.0.1:3746/health) (000: nothing listens)"
