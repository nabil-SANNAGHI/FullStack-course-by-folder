#!/usr/bin/env bash
# file: examples/5.4/lab-a-demo.sh
# Lab A's demo (Section 5.4.11): the compiled application, started as the real process
# (api-nest/dist/api-nest/bin/serve-nest.mjs), in turn on three ports: 3725 (normal),
# 3726 (LOG_LEVEL warn) and 3727 (an API_TOKEN that is too short: the process must end
# before it listens). Every server runs in a temporary folder that is removed on every
# exit and is stopped by its pid (TERM, then KILL after 2 s). It reads the LIVE tree (the
# compiled application in acme-orders/api-nest/dist: it runs `npm run build:nest` first).
# Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3725 3726 3727; do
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
  printf '%-22s %s %s\n' "$label" "$status" "$(head -c 62 "$tmp/body")"
}
page() { # label, URL: the refs on the page and whether a cursor came back; sets $next
  local label=$1 status
  status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$2")
  next=$(node -e 'const p = JSON.parse(require("fs").readFileSync(0, "utf8"));
    process.stdout.write(p.next ?? "")' < "$tmp/body")
  printf '%-22s %s refs %s, next cursor %s\n' "$label" "$status" \
    "$(node -e 'const p = JSON.parse(require("fs").readFileSync(0, "utf8"));
      process.stdout.write(p.items.map((o) => o.ref).join(","))' < "$tmp/body")" \
    "$([ -n "$next" ] && echo yes || echo no)"
}
rows() { # the placed-order log rows, without their time and pid
  grep '"order placed"' "$tmp/log" | sed -E 's/"time":"[^"]*",//; s/"pid":[0-9]+,//' | sed 's/^/  log /'
}
J='content-type: application/json'
TOKEN=a-demo-token-of-20-chars
echo '$ bash examples/5.4/lab-a-demo.sh'
for scenario in "3725 normal LOG_LEVEL=info" "3726 quiet LOG_LEVEL=warn"; do
  set -- $scenario
  echo "== $2 ($3)"
  start "$1" "API_TOKEN=$TOKEN" "$3"
  show "POST valid order" -X POST -H "$J" --data "$(order PO-1)" $BASE/orders
  echo "  Location: $(curl -s -m 3 -o /dev/null -D - -X POST -H "$J" \
    --data "$(order PO-2)" $BASE/orders | grep -i '^location:' | cut -d' ' -f2 | tr -d '\r')"
  show "POST invalid order" -X POST -H "$J" --data '{"ref":"PO-3"}' $BASE/orders
  show "GET /orders/PO-1" $BASE/orders/PO-1
  show "GET /orders/PO-3" $BASE/orders/PO-3
  page "GET /orders?limit=1" "$BASE/orders?limit=1"
  page "  with its cursor" "$BASE/orders?limit=1&cursor=$next"
  show "GET /orders?limit=0" "$BASE/orders?limit=0"
  stop
  rows
  echo "  lines in the store's log: $(wc -l < "$tmp/data-$1/orders.ndjson" | tr -d ' ')"
done
echo "== bad token (too short)"
start 3727 "API_TOKEN=short-secret"
for _ in $(seq 1 100); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
if kill -0 "$pid" 2>/dev/null; then echo "  still running"; else echo "  ended"; fi
sed 's/^/  /' "$tmp/log"
echo "  data folder made: $([ -e "$tmp/data-3727" ] && echo yes || echo no)"
stop
echo "ports after: $(code http://127.0.0.1:3725/health)" \
  "$(code http://127.0.0.1:3726/health) $(code http://127.0.0.1:3727/health)" \
  "(000: nothing listens)"
