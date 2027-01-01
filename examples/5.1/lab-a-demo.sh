#!/usr/bin/env bash
# file: examples/5.1/lab-a-demo.sh
# Lab A's demo (Section 5.1.11): the same seven requests against the Part 04 server and
# the Express app, each started on port 3701 in turn by lab-a-server.mts, in a temporary
# folder (TMPDIR) that is removed on every exit. Every server is stopped by its pid.
# Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
PORT=3701
BASE=http://127.0.0.1:$PORT
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
[ "$(code $BASE/health)" = 000 ] || { echo "port $PORT is in use"; exit 1; }
tmp=$(mktemp -d)
pid=""
stop() { # TERM first (the server has no handler: it ends), KILL after 2 s at most
  [ -n "$pid" ] || return 0
  kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
  kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  { wait "$pid"; } 2>/dev/null # this pid only, already ended
  pid=""
}
trap 'stop; rm -rf "$tmp"' EXIT
order='{"ref":"A/B","tenantId":"t1","currency":"EUR",'
order+='"lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
# status, then one header or the body's first bytes, for one request
show() { # label, then curl arguments; the path is the last argument
  local label=$1; shift
  printf '%-26s ' "$label"
  curl -s -m 3 -o "$tmp/body" -D "$tmp/head" "$@"
  local status
  status=$(head -n 1 "$tmp/head" | tr -d '\r' | cut -d' ' -f2)
  local extra="" type loc allow
  type=$(grep -i '^content-type:' "$tmp/head" | cut -d' ' -f2 | tr -d '\r')
  loc=$(grep -i '^location:' "$tmp/head" | cut -d' ' -f2 | tr -d '\r')
  allow=$(grep -i '^allow:' "$tmp/head" | cut -d' ' -f2- | tr -d '\r')
  case $label in
    *405*) extra="Allow: $allow" ;;
    POST*) extra="Location: $loc" ;;
    *export*) extra="$(wc -l < "$tmp/body") line(s), $type" ;;
    *) extra="$(head -c 38 "$tmp/body")" ;;
  esac
  echo "$status $extra"
}
run() { # server name
  mkdir "$tmp/$1"
  TMPDIR=$tmp/$1 PORT=$PORT node examples/5.1/lab-a-server.mts "$1" > "$tmp/$1.log" 2>&1 &
  pid=$!
  for _ in $(seq 1 100); do [ "$(code $BASE/health)" = 200 ] && break; sleep 0.05; done
  echo "== $1"
  show "GET /health" $BASE/health
  show "POST /orders" -X POST -H 'content-type: application/json' \
    --data "$order" $BASE/orders
  show "GET /orders/A%2FB" $BASE/orders/A%2FB
  show "GET /orders/export" $BASE/orders/export
  show "GET /orders (405)" $BASE/orders
  show "POST /orders/export (405)" -X POST $BASE/orders/export
  show "GET /orders/PO-404" $BASE/orders/PO-404
  stop
  [ -s "$tmp/$1.log" ] && { echo "server log:"; cat "$tmp/$1.log"; }
}
echo '$ bash examples/5.1/lab-a-demo.sh'
run part04
run express
echo "port after: $(code $BASE/health) (000: nothing listens)"
