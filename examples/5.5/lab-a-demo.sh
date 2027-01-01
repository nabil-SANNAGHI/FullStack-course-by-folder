#!/usr/bin/env bash
# file: examples/5.5/lab-a-demo.sh
# NOTE (Section 5.5.12): after Lab B the live tree is Lab B's, so this script no longer
# reproduces its saved output; those files are the record of the Lab A tree.
# Lab A's demo (Section 5.5.11): the compiled application, started as the real process
# (api-nest/dist/api-nest/bin/serve-nest.mjs), in turn on three ports: 3745 (normal),
# 3746 (LOG_LEVEL warn) and 3747 (an API_TOKEN that is too short: the process must end
# before it listens). The requests show the guard (401 with no or an unknown token, 403
# for a shopper on the export, 200 for /health with no token), the pipe (400
# INVALID_ORDER), the filter (BAD_JSON, NOT_FOUND on a path and a method that no route
# has) and the two log rows the pipeline writes (`handled`, `request rejected`). The
# stub tokens are a fixture. Every server runs in a temporary folder that is removed on
# every exit and is stopped by its pid (TERM, then KILL after 2 s). It reads the LIVE
# tree (the compiled application in acme-orders/api-nest/dist: it runs `npm run
# build:nest` first). Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3745 3746 3747; do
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
start() { # port, then the environment of the server
  local port=$1; shift
  env "$@" PATH="$PATH" READINESS_GRACE_MS=0 SHUTDOWN_TIMEOUT_MS=5000 \
    node acme-orders/api-nest/dist/api-nest/bin/serve-nest.mjs \
    --dir "$tmp/data-$port" --port "$port" > "$tmp/log" 2>&1 &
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
  printf '%-24s %s %s\n' "$label" "$status" "$(head -c 42 "$tmp/body")"
}
rows() { # the rows the pipeline wrote, without their time, pid, duration and app name
  grep -E '"(handled|request rejected|request failed)"' "$tmp/log" \
    | sed -E 's/"time":"[^"]*",//; s/"pid":[0-9]+,//; s/"ms":[0-9]+/"ms":N/' \
    | sed -E 's/"app":"api-nest",//; s/"level":"[a-z]+",//' | sed 's/^/  log /; s/,"status"/,\n      "status"/'
}
J='content-type: application/json'
TOKEN=a-demo-token-of-20-chars
ANA='authorization: Bearer tok-ana'
BO='authorization: Bearer tok-bo'
echo '$ bash examples/5.5/lab-a-demo.sh'
for scenario in "3745 normal LOG_LEVEL=info" "3746 quiet LOG_LEVEL=warn"; do
  set -- $scenario
  echo "== $2 ($3)"
  start "$1" "API_TOKEN=$TOKEN" "$3"
  show "GET /health, no token" $BASE/health
  show "GET /orders/PO-1, no token" $BASE/orders/PO-1
  show "GET /orders/PO-1, bad token" -H 'authorization: Bearer nope' $BASE/orders/PO-1
  show "POST valid, tok-ana" -X POST -H "$J" -H "$ANA" --data "$(order PO-1)" $BASE/orders
  show "POST invalid, tok-ana" -X POST -H "$J" -H "$ANA" --data '{"ref":"PO-2"}' $BASE/orders
  show "POST not JSON, tok-ana" -X POST -H "$J" -H "$ANA" --data '{' $BASE/orders
  show "GET /orders/PO-1, tok-bo" -H "$BO" $BASE/orders/PO-1
  show "GET /orders/export, tok-bo" -H "$BO" $BASE/orders/export
  show "GET /orders/export, tok-ana" -H "$ANA" $BASE/orders/export
  show "DELETE /orders/PO-1" -X DELETE -H "$ANA" $BASE/orders/PO-1
  show "GET /nowhere, no token" $BASE/nowhere
  stop
  rows
done
echo "== bad token (too short)"
start 3747 "API_TOKEN=short-secret"
for _ in $(seq 1 100); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
if kill -0 "$pid" 2>/dev/null; then echo "  still running"; else echo "  ended"; fi
sed 's/^/  /' "$tmp/log"
stop
echo "ports after: $(code http://127.0.0.1:3745/health)" \
  "$(code http://127.0.0.1:3746/health) $(code http://127.0.0.1:3747/health)" \
  "(000: nothing listens)"
