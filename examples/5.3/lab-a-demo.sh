#!/usr/bin/env bash
# file: examples/5.3/lab-a-demo.sh
# Lab A's demo (Section 5.3.11): the compiled application behind the few lines of HTTP of
# lab-a-demo-server.mjs, started in turn on three ports: 3713 (normal), 3714 (LOG_LEVEL
# warn) and 3715 (an API_TOKEN that is too short: the process must end before it
# listens). Every server runs in a temporary folder that is removed on every exit and is
# stopped by its pid (TERM, then KILL after 2 s). It reads the LIVE tree (the compiled
# application in acme-orders/api-nest/dist: it runs `npm run build:nest` first).
# Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3713 3714 3715; do
  [ "$(code http://127.0.0.1:$port/orders/x)" = 000 ] || {
    echo "port $port is in use"; exit 1
  }
done
(cd acme-orders && npm run build:nest > /dev/null 2>&1) || {
  echo "build failed"; exit 1
}
tmp=$(mktemp -d)
pid=""
stop() {
  [ -n "$pid" ] || return 0
  kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
  kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  { wait "$pid"; } 2>/dev/null # this pid only, already ended
  pid=""
}
trap 'stop; rm -rf "$tmp"' EXIT
order() { # a ref: the order of the suite, with that ref
  printf '{"ref":"%s","tenantId":"t1","currency":"EUR",' "$1"
  printf '"lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
}
start() { # port, then the environment of the server
  local port=$1; shift
  env "$@" PORT=$port DATA_DIR=$tmp/data-$port \
    node examples/5.3/lab-a-demo-server.mjs > "$tmp/log" 2>&1 &
  pid=$!
  BASE=http://127.0.0.1:$port
  for _ in $(seq 1 100); do
    [ "$(code $BASE/orders/x)" = 404 ] && return 0
    kill -0 "$pid" 2>/dev/null || return 0
    sleep 0.05
  done
}
show() { # label, then curl arguments (the URL last): the status and the body
  local label=$1 status
  shift
  status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$@")
  printf '%-20s %s %s\n' "$label" "$status" "$(head -c 64 "$tmp/body")"
}
rows() { # the log rows without their time
  sed -E 's/"time":"[^"]*",//' "$tmp/log" | sed 's/^/  log /'
}
J='content-type: application/json'
TOKEN=a-demo-token-of-20-chars
echo '$ bash examples/5.3/lab-a-demo.sh'
for scenario in "3713 normal LOG_LEVEL=info" "3714 quiet LOG_LEVEL=warn"; do
  set -- $scenario
  echo "== $2 ($3)"
  start "$1" "API_TOKEN=$TOKEN" "$3"
  show "POST valid order" -X POST -H "$J" --data "$(order PO-1)" $BASE/orders
  show "POST invalid order" -X POST -H "$J" --data '{"ref":"PO-2"}' $BASE/orders
  show "GET /orders/PO-1" $BASE/orders/PO-1
  show "GET /orders/PO-2" $BASE/orders/PO-2
  stop
  rows
  echo "  lines in the store's log: $(wc -l < "$tmp/data-$1/orders.ndjson" | tr -d ' ')"
done
echo "== bad token (too short)"
start 3715 "API_TOKEN=short-secret"
for _ in $(seq 1 100); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
if kill -0 "$pid" 2>/dev/null; then echo "  still running"; else echo "  ended"; fi
sed 's/^/  /' "$tmp/log"
echo "  data folder made: $([ -e "$tmp/data-3715" ] && echo yes || echo no)"
stop
echo "ports after: $(code http://127.0.0.1:3713/orders/x)" \
  "$(code http://127.0.0.1:3714/orders/x) $(code http://127.0.0.1:3715/orders/x)" \
  "(000: nothing listens)"
