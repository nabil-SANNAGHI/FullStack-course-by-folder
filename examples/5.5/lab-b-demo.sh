#!/usr/bin/env bash
# file: examples/5.5/lab-b-demo.sh
# Lab B's demo (Section 5.5.12): the compiled application, started as the real process
# (api-nest/dist/api-nest/bin/serve-nest.mjs), in turn on two ports: 3745 (the default
# body limit) and 3746 (BODY_LIMIT_BYTES=200); 3747 is checked free and left alone. The
# requests show the request id (echoed when it is safe, a UUID otherwise), the 405 with
# Allow where Lab A answered 404, a body that is not JSON on a route that has no body
# (405, not 400), the 413 and the log rows with their requestId. The stub tokens are a
# fixture; the readiness poll asks /livez, which no Nest row records. Every server runs
# in a temporary folder that is removed on every exit and is stopped by its pid (TERM,
# then KILL after 2 s). It reads the LIVE tree (the compiled
# application in acme-orders/api-nest/dist: it runs `npm run build:nest` first). Run from
# the repository root, under `timeout`.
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
    [ "$(code $BASE/livez)" = 200 ] && return 0
    kill -0 "$pid" 2>/dev/null || return 0
    sleep 0.05
  done
}
show() { # label, then curl arguments (the URL last): status, request id, Allow, body
  local label=$1 status id allow
  shift
  status=$(curl -s -m 3 -D "$tmp/head" -o "$tmp/body" -w '%{http_code}' "$@")
  id=$(grep -i '^x-request-id:' "$tmp/head" | cut -d' ' -f2 | tr -d '\r')
  [ ${#id} -eq 36 ] && id=uuid
  allow=$(grep -i '^allow:' "$tmp/head" | cut -d' ' -f2- | tr -d '\r')
  printf '%-27s %s id=%s%s %s\n' "$label" "$status" "$id" "${allow:+ allow=$allow}" \
    "$(head -c 30 "$tmp/body")"
}
rows() { # the rows the pipeline wrote: message, request id (a UUID is shown as uuid)
  grep -E '"(handled|request rejected|request failed)"' "$tmp/log" \
    | sed -E 's/.*"msg":"([^"]*)".*"requestId":"([^"]*)".*/\1 \2/; s/ [0-9a-f-]{36}$/ uuid/' \
    | sed 's/^/  log /'
}
J='content-type: application/json'
TOKEN=a-demo-token-of-20-chars
ANA='authorization: Bearer tok-ana'
echo '$ bash examples/5.5/lab-b-demo.sh'
echo "== default limit (3745)"
start 3745 "API_TOKEN=$TOKEN" LOG_LEVEL=info
show "GET /health, id demo-1" -H 'x-request-id: demo-1' $BASE/health
show "GET /health, id has space" -H 'x-request-id: bad id' $BASE/health
show "GET /orders/PO-1, no token" $BASE/orders/PO-1
show "POST not JSON, tok-ana" -X POST -H "$J" -H "$ANA" -H 'x-request-id: demo-4' \
  --data '{' $BASE/orders
show "POST /health, not JSON" -X POST -H "$J" -H "$ANA" --data '{' $BASE/health
show "POST /orders/PO-1, not JSON" -X POST -H "$J" -H "$ANA" --data '{' $BASE/orders/PO-1
show "DELETE /orders" -X DELETE -H "$ANA" $BASE/orders
show "PUT /orders/export" -X PUT -H "$ANA" $BASE/orders/export
show "GET /nowhere" -H "$ANA" $BASE/nowhere
stop
rows
echo "== BODY_LIMIT_BYTES=200 (3746)"
start 3746 "API_TOKEN=$TOKEN" LOG_LEVEL=info BODY_LIMIT_BYTES=200
show "POST valid order, tok-ana" -X POST -H "$J" -H "$ANA" --data "$(order PO-1)" $BASE/orders
show "POST 201 bytes, tok-ana" -X POST -H "$J" -H "$ANA" \
  --data "$(printf '{"ref":"%s"}' "$(head -c 191 /dev/zero | tr '\0' x)")" $BASE/orders
stop
rows
echo "ports after: $(code http://127.0.0.1:3745/health)" \
  "$(code http://127.0.0.1:3746/health) $(code http://127.0.0.1:3747/health)" \
  "(000: nothing listens)"
