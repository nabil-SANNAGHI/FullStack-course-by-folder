#!/usr/bin/env bash
# file: examples/5.6/lab-b-demo.sh
# Lab B's demo (Section 5.6.12): the measuring server of api-nest/test/serve-variant.mjs
# in turn on two reserved ports: 3748 ("lab": the tenant in AsyncLocalStorage, as built)
# and 3749 ("request-5": Scope.REQUEST guard and interceptor above a chain of five).
# The same requests go to both and the script compares the two columns: the variant
# answers the same, it only builds more per request. The stub tokens are a fixture.
# Each server is stopped by its pid (TERM, then KILL after 2 s). It reads the LIVE tree
# (it runs `npm run build:nest` first). Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3748 3749; do
  [ "$(code http://127.0.0.1:$port/health)" = 000 ] || {
    echo "port $port is in use"; exit 1
  }
done
(cd acme-orders && npm run build:nest > /dev/null 2>&1) || { echo "build failed"; exit 1; }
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
J='content-type: application/json'
ANA='authorization: Bearer tok-ana'
GUS='authorization: Bearer tok-gus'
order='{"ref":"PO-1","tenantId":"t1","currency":"EUR","lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
run() { # variant, port: one line per request, "label status body"
  node acme-orders/api-nest/dist/api-nest/test/serve-variant.mjs "$1" "$2" \
    > "$tmp/log" 2>&1 &
  pid=$!
  for _ in $(seq 1 100); do
    [ "$(code http://127.0.0.1:$2/health)" = 200 ] && break
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.05
  done
  local base=http://127.0.0.1:$2 status
  show() { # label, then curl arguments (the URL last)
    local label=$1
    shift
    status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$@")
    printf '%-26s %s %s\n' "$label" "$status" "$(head -c 40 "$tmp/body")"
  }
  show "GET /orders, no token" "$base/orders"
  show "POST PO-1, tok-ana" -X POST -H "$J" -H "$ANA" --data "$order" "$base/orders"
  show "GET PO-1, tok-ana" -H "$ANA" "$base/orders/PO-1"
  show "GET PO-1, tok-gus" -H "$GUS" "$base/orders/PO-1"
  show "GET /orders, tok-gus" -H "$GUS" "$base/orders"
  show "tok-ana says t-globex" -H "$ANA" -H 'x-tenant-id: t-globex' "$base/orders/PO-1"
  stop
}
echo '$ bash examples/5.6/lab-b-demo.sh'
run lab 3748 > "$tmp/lab.txt"
run request-5 3749 > "$tmp/request-5.txt"
echo "== lab on 3748 (the tenant in AsyncLocalStorage)"
cat "$tmp/lab.txt"
echo "== request-5 on 3749 (Scope.REQUEST enhancers above a chain of five)"
cat "$tmp/request-5.txt"
cmp -s "$tmp/lab.txt" "$tmp/request-5.txt" && echo "the two columns are equal" \
  || echo "the two columns DIFFER"
echo "ports after: $(code http://127.0.0.1:3748/health) $(code http://127.0.0.1:3749/health)" \
  "(000: nothing listens)"
