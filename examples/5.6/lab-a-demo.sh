#!/usr/bin/env bash
# file: examples/5.6/lab-a-demo.sh
# Lab A's demo (Section 5.6.11), adapted from examples/5.5/lab-a-demo.sh: the compiled
# application, started as the real process (api-nest/dist/api-nest/bin/serve-nest.mjs),
# in turn on three ports: 3745 (the default registry), 3746 (TENANTS_JSON lists only
# t-acme) and 3747, twice (first HANDLER_TIMEOUT_MS=soon, then a TENANTS_JSON that is
# not JSON: each process must end with exit code 2 before it listens, and name the
# variable, never the value). The requests show the
# tenant layer: an order of t-acme is a 404 for t-globex, the list of t-globex is empty,
# a lying x-tenant-id is 403 TENANT_MISMATCH, an unlisted tenant is 403 TENANT_DISABLED,
# and the filter's rows carry the tenant (`tenantId`). The stub tokens are a fixture.
# Every server runs in a temporary folder that is removed on every exit and is stopped
# by its pid (TERM, then KILL after 2 s). It reads the LIVE tree (the compiled
# application in acme-orders/api-nest/dist: it runs `npm run build:nest` first). Run
# from the repository root, under `timeout`.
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
    | sed -E 's/"app":"api-nest",//; s/"level":"[a-z]+",//; s/,"requestId":"[^"]*"//' | sed 's/^/  log /; s/,"status"/,\n      "status"/'
}
echo '$ bash examples/5.6/lab-a-demo.sh'
J='content-type: application/json'
TOKEN=a-demo-token-of-20-chars
ANA='authorization: Bearer tok-ana'
GUS='authorization: Bearer tok-gus'
echo "== default registry (3745)"
start 3745 "API_TOKEN=$TOKEN"
show "GET /orders/PO-1, no token" $BASE/orders/PO-1
show "POST valid, tok-ana" -X POST -H "$J" -H "$ANA" --data "$(order PO-1)" $BASE/orders
show "GET /orders/PO-1, tok-ana" -H "$ANA" $BASE/orders/PO-1
show "GET /orders/PO-1, tok-gus" -H "$GUS" $BASE/orders/PO-1
show "GET /orders, tok-gus" -H "$GUS" $BASE/orders
show "GET /orders, tok-ana" -H "$ANA" $BASE/orders
show "tok-ana, x-tenant-id t-globex" -H "$ANA" -H 'x-tenant-id: t-globex' \
  $BASE/orders/PO-1
show "tok-ana, x-tenant-id t-acme" -H "$ANA" -H 'x-tenant-id: t-acme' $BASE/orders/PO-1
stop
rows
echo "== only t-acme is listed (3746)"
start 3746 "API_TOKEN=$TOKEN" 'TENANTS_JSON={"tenants":{"t-acme":{}}}'
show "POST valid, tok-ana" -X POST -H "$J" -H "$ANA" --data "$(order PO-1)" $BASE/orders
show "GET /orders/PO-1, tok-ana" -H "$ANA" $BASE/orders/PO-1
show "GET /orders/PO-1, tok-gus" -H "$GUS" $BASE/orders/PO-1
stop
rows
refused() { # label, then the environment of a server that must end before it listens
  local label=$1; shift
  echo "== $label (3747)"
  start 3747 "API_TOKEN=$TOKEN" "$@"
  for _ in $(seq 1 100); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
  if kill -0 "$pid" 2>/dev/null; then echo "  still running"; else
    { wait "$pid"; } 2>/dev/null; echo "  ended, exit code $?"; pid=""
  fi
  sed 's/^/  /' "$tmp/log"
  stop
}
refused "HANDLER_TIMEOUT_MS=soon" HANDLER_TIMEOUT_MS=soon
refused "TENANTS_JSON is not JSON" 'TENANTS_JSON=not json s3cr3t'
stop
echo "ports after: $(code http://127.0.0.1:3745/health)" \
  "$(code http://127.0.0.1:3746/health) $(code http://127.0.0.1:3747/health)" \
  "(000: nothing listens)"
