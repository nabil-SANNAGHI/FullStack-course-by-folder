#!/usr/bin/env bash
# file: examples/5.2/lab-b-demo.sh
# Lab B's demo (Section 5.2.12): the two roots. Part 1 (port 3707): the PROCESS root,
# api-express/bin/serve-express.mts (startApp, createExpressServer, createExpressApp,
# createApp) over a real file store in a temporary folder: three orders, a list in two
# pages, a forged cursor, SIGTERM. Part 2 (ports 3708 and 3709): the APP root, createApp
# twice in one process (lab-b-server.mts two): app A with the prefix "/v1", app B with
# none, each over its own fake. Part 3: a bad prefix at start. Every server is started
# with `&` and ended by its pid (TERM, then KILL after 2 s); the temporary folder (mktemp
# -d) is removed on every exit. Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
root=$PWD
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for p in 3707 3708 3709; do
  [ "$(code http://127.0.0.1:$p/health)" = 000 ] || { echo "port $p is in use"; exit 1; }
done
tmp=$(mktemp -d)
pid=""
stop() { # TERM first, KILL after 2 s at most; sets $status (this pid only)
  [ -n "$pid" ] || return 0
  kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
  kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  { wait "$pid"; } 2>/dev/null
  status=$?
  pid=""
}
trap 'stop; rm -rf "$tmp"' EXIT
order() { # a ref: an order with that ref
  printf '{"ref":"%s","tenantId":"t1","currency":"EUR",' "$1"
  printf '"lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
}
J='content-type: application/json'
show() { # label, then curl arguments (the URL last): the status and the body's start
  local label=$1; shift
  local status
  status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$@")
  printf '%-26s %s %s\n' "$label" "$status" "$(head -c 54 "$tmp/body")"
}
page() { # label, URL: the status, the refs in the page, and whether a cursor came back
  local status more=no
  status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$2")
  grep -q '"next"' "$tmp/body" && more=yes
  printf '%-26s %s refs: %s next: %s\n' "$1" "$status" \
    "$(grep -o '"ref":"[^"]*"' "$tmp/body" | cut -d'"' -f4 | tr '\n' ' ')" "$more"
}
echo '$ bash examples/5.2/lab-b-demo.sh'
echo "## The process root: serve-express.mts, port 3707"
echo '$ node acme-orders/api-express/bin/serve-express.mts --dir DIR --port 3707'
env PATH="$PATH" API_TOKEN=tok_fake1_abcdefghijklmnop READINESS_GRACE_MS=100 \
  SHUTDOWN_TIMEOUT_MS=3000 \
  node acme-orders/api-express/bin/serve-express.mts --dir "$tmp/data" --port 3707 \
  > "$tmp/serve.log" 2>&1 &
pid=$!
base=http://127.0.0.1:3707
for _ in $(seq 1 100); do [ "$(code $base/readyz)" = 200 ] && break; sleep 0.1; done
echo "probes: /livez $(code $base/livez), /readyz $(code $base/readyz)"
for n in 1 2 3; do
  echo "POST PO-$n: $(code -X POST -H "$J" --data "$(order PO-$n)" $base/orders)"
done
page "GET /orders?limit=2" "$base/orders?limit=2"
next=$(grep -o '"next":"[^"]*"' "$tmp/body" | cut -d'"' -f4)
page "GET ...&cursor=<next>" "$base/orders?limit=2&cursor=$next"
forged=$(node examples/5.2/lab-b-cursor.mts PO-3 1)
show "cursor: PO-3 at position 1" "$base/orders?cursor=$forged"
echo '$ kill -TERM PID'
stop
echo "exit code: $status"

echo "## The app root: createApp twice in one process, ports 3708 and 3709"
echo '$ node examples/5.2/lab-b-server.mts two   # PORT_A=3708 PORT_B=3709'
PORT_A=3708 PORT_B=3709 node examples/5.2/lab-b-server.mts two > "$tmp/two.log" 2>&1 &
pid=$!
for _ in $(seq 1 100); do [ "$(code http://127.0.0.1:3709/health)" = 200 ] && break; sleep 0.05; done
a=http://127.0.0.1:3708
b=http://127.0.0.1:3709
forged=$(node examples/5.2/lab-b-cursor.mts PO-3 1)
echo "app A: prefix /v1, PO-1 PO-2 PO-3"
show "GET /v1/orders/PO-1" $a/v1/orders/PO-1
show "GET /orders/PO-1" $a/orders/PO-1
show "GET /V1/orders/PO-1" $a/V1/orders/PO-1
show "GET /health" $a/health
show "GET /v1/health" $a/v1/health
page "GET /v1/orders?limit=2" "$a/v1/orders?limit=2"
show "cursor: PO-3 at position 1" "$a/v1/orders?cursor=$forged"
echo "app B: no prefix, PO-9"
show "GET /orders/PO-9" $b/orders/PO-9
show "GET /orders/PO-1" $b/orders/PO-1
stop
[ -s "$tmp/two.log" ] && { echo "server log:"; cat "$tmp/two.log"; }
echo "ports after: $(code $a/health) $(code $b/health) (000: nothing listens)"
echo "## A bad prefix"
echo '$ node examples/5.2/lab-b-server.mts bad'
node examples/5.2/lab-b-server.mts bad 2>&1
echo "port 3707 after: $(code $base/health)"
