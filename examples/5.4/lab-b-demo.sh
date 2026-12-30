#!/usr/bin/env bash
# file: examples/5.4/lab-b-demo.sh
# Lab B's demo (Section 5.4.12): the compiled application, started as the real process
# (api-nest/dist/api-nest/bin/serve-nest.mjs), in turn on three ports: 3728 (normal: the
# headers, the export, the 404s of the strict paths), 3729 (BODY_LIMIT_BYTES=64: a body
# over the limit) and 3730 (the same data folder as 3728, after a restart: the export
# reads what the first process stored). Every server runs in a temporary folder that is
# removed on every exit and is stopped by its pid (TERM, then KILL after 2 s). It reads
# the LIVE tree (the compiled application in acme-orders/api-nest/dist: it runs
# `npm run build:nest` first). Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3728 3729 3730; do
  [ "$(code http://127.0.0.1:$port/health)" = 000 ] || {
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
start() { # port, data folder, then the environment of the server
  local port=$1 dir=$2; shift 2
  env "$@" PATH="$PATH" READINESS_GRACE_MS=0 SHUTDOWN_TIMEOUT_MS=5000 \
    node acme-orders/api-nest/dist/api-nest/bin/serve-nest.mjs \
    --dir "$dir" --port "$port" > "$tmp/log" 2>&1 &
  pid=$!
  BASE=http://127.0.0.1:$port
  for _ in $(seq 1 100); do
    [ "$(code $BASE/health)" = 200 ] && return 0
    kill -0 "$pid" 2>/dev/null || return 0
    sleep 0.05
  done
}
show() { # label, then curl arguments (the URL last): the status and the body
  local label=$1 status
  shift
  status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$@")
  printf '%-24s %s %s\n' "$label" "$status" "$(head -c 56 "$tmp/body")"
}
header() { # label, header name, URL: the header's value, or "absent"
  local value
  value=$(curl -s -m 3 -D - -o /dev/null "$3" | tr -d '\r' \
    | grep -i "^$2:" | cut -d' ' -f2-)
  printf '%-24s %s\n' "$1" "${value:-absent}"
}
J='content-type: application/json'
TOKEN=a-demo-token-of-20-chars
echo '$ bash examples/5.4/lab-b-demo.sh'
echo "== normal (port 3728)"
start 3728 "$tmp/data" "API_TOKEN=$TOKEN"
show "POST PO-1" -X POST -H "$J" --data "$(order PO-1)" $BASE/orders
show "POST po-2 (lower case)" -X POST -H "$J" --data "$(order po-2)" $BASE/orders
curl -s -m 3 -i $BASE/orders/export | tr -d '\r' \
  | grep -i -E '^(HTTP/|content-type:|transfer-encoding:)' | sed 's/^/  export: /'
curl -s -m 3 $BASE/orders/export | cut -c1-34 | sed 's/^/  line: /'
show "GET /orders/PO-1" $BASE/orders/PO-1
show "GET /orders/po-2" $BASE/orders/po-2
show "GET /orders/ (slash)" $BASE/orders/
show "GET /ORDERS/PO-1" $BASE/ORDERS/PO-1
show "GET /orders/export/" $BASE/orders/export/
header "x-powered-by" x-powered-by $BASE/orders/PO-1
header "etag" etag $BASE/orders/PO-1
header "content-type" content-type $BASE/orders/PO-1
stop
echo "== small body limit (port 3729)"
start 3729 "$tmp/data-small" "API_TOKEN=$TOKEN" BODY_LIMIT_BYTES=64
show "POST PO-1 (over 64 bytes)" -X POST -H "$J" --data "$(order PO-1)" $BASE/orders
show "POST tiny body" -X POST -H "$J" --data '{}' $BASE/orders
stop
echo "== restart over the same data folder (port 3730)"
start 3730 "$tmp/data" "API_TOKEN=$TOKEN"
curl -s -m 3 $BASE/orders/export | cut -c1-20 | sed 's/^/  line: /'
stop
echo "ports after: $(code http://127.0.0.1:3728/health)" \
  "$(code http://127.0.0.1:3729/health) $(code http://127.0.0.1:3730/health)" \
  "(000: nothing listens)"
