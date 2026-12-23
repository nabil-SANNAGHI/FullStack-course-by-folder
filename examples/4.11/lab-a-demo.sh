#!/usr/bin/env bash
# file: examples/4.11/lab-a-demo.sh
# Lab A's demo (Section 4.11.11): the lab's own fixture as a server on port 3689, a slow
# upload in flight, SIGTERM, /readyz flipping to 503 before the drain, the upload still
# answered 201, exit code 0 and the log lines that were flushed. Run from the repository
# root, under `timeout`. The app is started here with `&` and stopped by its pid; the
# temporary folder is removed on every exit. No token is involved.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
PORT=3689
BASE=http://127.0.0.1:$PORT
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
[ "$(code $BASE/livez)" = 000 ] || { echo "port $PORT is in use"; exit 1; }
tmp=$(mktemp -d)
pid=""
cleanup() {
  [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  rm -rf "$tmp"
}
trap cleanup EXIT
mkdir "$tmp/orders"
printf '%s' '{"ref":"PO-9","tenantId":"t1","currency":"EUR","lines":[' \
  '{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}' > "$tmp/order.json"
PORT=$PORT DATA_DIR=$tmp/orders SHUTDOWN_TIMEOUT_MS=10000 READINESS_GRACE_MS=1500 \
  node acme-orders/server/test/fixtures/graceful-fixture.mts > "$tmp/app.log" 2>&1 &
pid=$!
for _ in $(seq 1 100); do [ "$(code $BASE/livez)" = 200 ] && break; sleep 0.05; done
echo "before the signal: /livez $(code $BASE/livez), /readyz $(code $BASE/readyz)"
curl -s -m 20 -X POST -H 'content-type: application/json' --limit-rate 25 \
  --data-binary @"$tmp/order.json" -o /dev/null -w 'upload answered %{http_code}\n' \
  $BASE/orders > "$tmp/upload.txt" &
upload=$!
sleep 0.5
echo "signal: SIGTERM sent while the upload is in flight"
kill -TERM "$pid"
ready=000
for _ in $(seq 1 60); do
  ready=$(code $BASE/readyz)
  [ "$ready" = 503 ] && break
  sleep 0.05
done
echo "during the grace step: /readyz $ready, /livez $(code $BASE/livez)"
wait "$upload"
cat "$tmp/upload.txt"
wait "$pid"
echo "exit code of the app: $?"
echo "after the exit: /livez $(code $BASE/livez) (000: nothing listens)"
echo "log lines the app flushed before it exited:"
# time and level are left out of each line (they vary, and the lines would be long)
sed -E 's/^\{"time":"[^"]*","level":"[a-z]+",/{/; s/"ms":[0-9]+/"ms":<ms>/;
  s/"requestId":"[^"]*"/"requestId":"<id>"/' "$tmp/app.log"
kill -0 "$pid" 2>/dev/null && echo "app still alive" || echo "app process gone"
