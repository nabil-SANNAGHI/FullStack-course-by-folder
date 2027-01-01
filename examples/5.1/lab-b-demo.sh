#!/usr/bin/env bash
# file: examples/5.1/lab-b-demo.sh
# Lab B's demo (Section 5.1.12): api-express/bin/serve-express.mts as a process. Part 1
# (port 3702): probes and the Express routes with their ids and access lines, then
# SIGTERM while a slow upload is in flight (the Part 04 drain on the Express server).
# Part 2 (port 3703): --dir and --port, WORKERS=2 ignored (one process), and an invalid
# configuration. Temporary folders (mktemp -d) are removed on every exit; every server is
# started with `&` and ended by its pid. Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
root=$PWD
TOKEN=tok_fake1_abcdefghijklmnop
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for p in 3702 3703; do
  [ "$(code http://127.0.0.1:$p/livez)" = 000 ] || { echo "port $p is in use"; exit 1; }
done
tmp=$(mktemp -d)
pid=""
trap '[ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"; rm -rf "$tmp"' EXIT
# A stable line: without the time, the process id, the elapsed ms, the reason, the
# settings and any generated request id.
norm() {
  sed -E 's/^\{"time":"[^"]*","level":"[a-z]+",/{/; s/"pid":[0-9]+,//;
    s/"ms":[0-9]+/"ms":<ms>/; s/"reason":"SIGTERM",//; s/,"config":\{[^}]*\}//;
    s/"requestId":"[0-9a-f-]{36}"/"requestId":"<uuid>"/'
}
# An access line, shortened: method, status, route, tenant and request id.
short() {
  sed -E '/^\{"msg":"access"/ {
    s/^\{"msg":"access","tenantId":"([^"]*)","method":"([A-Z]+)","status":([0-9]+)/access \2 \3 tenant=\1/
    s/,"route":"([^"]*)","requestId":"([^"]*)"\}/ route=\1 id=\2/
    s/,"requestId":"([^"]*)"\}/ route=- id=\1/
  }'
}
serve() { # LOGFILE, then env assignments and arguments after --
  local log=$1; shift
  local envs=() args=()
  while [ $# -gt 0 ] && [ "$1" != -- ]; do envs+=("$1"); shift; done
  shift
  args=("$@")
  env PATH="$PATH" API_TOKEN=$TOKEN READINESS_GRACE_MS=300 SHUTDOWN_TIMEOUT_MS=5000 \
    "${envs[@]}" node api-express/bin/serve-express.mts "${args[@]}" > "$log" 2>&1 &
  pid=$!
}
wait_for() { # URL: ready within 10 s
  for _ in $(seq 1 100); do [ "$(code "$1")" = 200 ] && return 0; sleep 0.1; done
  return 1
}
wait_exit() { # waits (bounded) for $pid to end; sets $status
  for _ in $(seq 1 100); do kill -0 "$pid" 2>/dev/null || break; sleep 0.1; done
  kill -0 "$pid" 2>/dev/null && { echo "still running"; kill -KILL "$pid"; }
  { wait "$pid"; } 2>/dev/null; status=$?
  pid=""
}
order='{"ref":"PO-1","tenantId":"t1","currency":"EUR",'
order+='"lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
printf '%s' "$order" > "$tmp/order.json"

cd acme-orders || exit 1
echo '$ bash examples/5.1/lab-b-demo.sh'
echo "## The Express server, port 3702"
echo '$ node api-express/bin/serve-express.mts   # PORT=3702'
serve "$tmp/one.log" DATA_DIR="$tmp/one" PORT=3702 --
wait_for http://127.0.0.1:3702/readyz || { echo "no answer on 3702"; exit 1; }
base=http://127.0.0.1:3702
echo "probes: /livez $(code $base/livez), /readyz $(code $base/readyz)"
curl -s -m 3 -D "$tmp/head" -o /dev/null -X POST -H 'content-type: application/json' \
  -H 'x-request-id: demo-1' -H 'x-tenant-id: t1' --data-binary @"$tmp/order.json" \
  $base/orders
echo "POST /orders: $(head -n 1 "$tmp/head" | tr -d '\r')," \
  "$(grep -i '^x-request-id:' "$tmp/head" | tr -d '\r')," \
  "$(grep -i '^location:' "$tmp/head" | tr -d '\r')"
echo "GET /orders/PO-1: $(code $base/orders/PO-1)"
echo "GET /orders/: $(curl -s -m 3 -w ' %{http_code}' $base/orders/)"
echo "HEAD /orders/PO-1: $(curl -s -m 3 -I -o /dev/null -w '%{http_code}' $base/orders/PO-1)"
echo "id when none is sent: $(curl -s -m 3 -D - -o /dev/null $base/health \
  | grep -i '^x-request-id:' | tr -d '\r' | sed -E 's/[0-9a-f-]{36}/<uuid>/')"
sleep 0.3 # the access lines are written when each response closes
echo "access lines:"
grep '"access"' "$tmp/one.log" | norm | short

echo "## SIGTERM with a slow upload in flight (READINESS_GRACE_MS=300)"
echo '$ curl --limit-rate 25 -X POST ... & kill -TERM PID'
curl -s -m 25 -X POST -H 'content-type: application/json' -H 'x-request-id: slow-1' \
  --limit-rate 25 --data-binary @"$tmp/order.json" -o /dev/null \
  -w 'upload answered %{http_code}\n' $base/orders > "$tmp/upload.txt" &
upload=$!
sleep 0.5
kill -TERM "$pid"
ready=000
for _ in $(seq 1 60); do
  ready=$(code $base/readyz)
  [ "$ready" = 503 ] && break
  sleep 0.1
done
echo "during the grace step: /readyz $ready"
{ wait "$upload"; } 2>/dev/null
cat "$tmp/upload.txt"
wait_exit
echo "exit code: $status"
echo "after the exit: port $(code $base/livez) (000: nothing listens)"
echo "log lines of the stop:"
grep -E 'shutdown|drained|slow-1' "$tmp/one.log" | norm | short

echo "## One process, flags, WORKERS ignored, port 3703"
echo '$ WORKERS=2 node api-express/bin/serve-express.mts --dir DIR --port 3703'
serve "$tmp/two.log" WORKERS=2 PORT=1 -- --dir "$tmp/two" --port 3703
wait_for http://127.0.0.1:3703/readyz || { echo "no answer on 3703"; exit 1; }
echo "listening on 3703 (the flag beat PORT=1): /readyz $(code http://127.0.0.1:3703/readyz)"
echo "child processes of the server: $(pgrep -P "$pid" | wc -l)"
echo "worker lines in the log: $(grep -c 'worker started' "$tmp/two.log")"
kill -TERM "$pid"
wait_exit
echo "exit code: $status"

echo "## An invalid configuration"
echo '$ PORT=not-a-port node api-express/bin/serve-express.mts; echo "exit code $?"'
PATH="$PATH" API_TOKEN=$TOKEN PORT=not-a-port node api-express/bin/serve-express.mts 2>&1
echo "exit code $?"
