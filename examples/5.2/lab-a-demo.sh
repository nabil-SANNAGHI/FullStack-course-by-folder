#!/usr/bin/env bash
# file: examples/5.2/lab-a-demo.sh
# Lab A's demo (Section 5.2.11): the same requests against the Part 04 server and the
# Express app, each started in turn by lab-a-server.mts: "normal" on port 3704 (Part 04)
# or 3705 (Express), the "small-limit" scenario on 3706, in a temporary folder (TMPDIR)
# that is removed on every exit. Every server is stopped by its pid. The raw request that
# declares a body it never sends uses bash's /dev/tcp and waits 3 s at most.
# Run from the repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3704 3705 3706; do
  [ "$(code http://127.0.0.1:$port/health)" = 000 ] || { echo "port $port is in use"; exit 1; }
done
tmp=$(mktemp -d)
pid=""
stop() { # TERM first (the server has no handler: it ends), KILL after 2 s at most
  [ -n "$pid" ] || return 0
  kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
  kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  { wait "$pid"; } 2>/dev/null # this pid only, already ended
  pid=""
  [ -s "$tmp/log" ] && { echo "  server log:"; cat "$tmp/log"; }
}
trap 'stop; rm -rf "$tmp"' EXIT
order() { # a ref: the order of the suite, with that ref
  printf '{"ref":"%s","tenantId":"t1","currency":"EUR",' "$1"
  printf '"lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
}
start() { # server, scenario, port
  mkdir "$tmp/$1-$2"
  TMPDIR=$tmp/$1-$2 PORT=$3 node examples/5.2/lab-a-server.mts "$1" "$2" \
    > "$tmp/log" 2>&1 &
  pid=$!
  BASE=http://127.0.0.1:$3
  PORT=$3
  for _ in $(seq 1 100); do [ "$(code $BASE/health)" = 200 ] && break; sleep 0.05; done
}
show() { # label, then curl arguments (the URL last): the status and the body's start
  local label=$1; shift
  local status
  status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$@")
  printf '%-24s %s %s\n' "$label" "$status" "$(head -c 60 "$tmp/body")"
}
page() { # label, URL: the status, the refs in the page, and whether a cursor came back
  local status more=no
  status=$(curl -s -m 3 -o "$tmp/body" -w '%{http_code}' "$2")
  grep -q '"next"' "$tmp/body" && more=yes
  printf '%-24s %s refs: %s next: %s\n' "$1" "$status" \
    "$(grep -o '"ref":"[^"]*"' "$tmp/body" | cut -d'"' -f4 | tr '\n' ' ')" "$more"
}
raw() { # a body of 1000 bytes is declared and none is sent: the first line back
  local line=""
  exec 3<>"/dev/tcp/127.0.0.1/$PORT"
  printf 'POST /orders HTTP/1.1\r\nhost: x\r\ncontent-type: application/json\r\n' >&3
  printf 'content-length: 1000\r\n\r\n' >&3
  IFS= read -r -t 3 line <&3
  exec 3>&-
  line=${line%$'\r'}
  printf '%-24s %s\n' "declared 1000, no body" "${line:-(no answer in 3 s)}"
}
J='content-type: application/json'
run() { # server, normal port
  echo "== $1"
  start "$1" normal "$2"
  show "POST body {" -X POST -H "$J" --data '{' $BASE/orders
  show "POST invalid order" -X POST -H "$J" --data '{"ref":"PO-1"}' $BASE/orders
  show "GET /orders/%E0%A4%A" $BASE/orders/%E0%A4%A
  if [ "$1" = express ]; then
    for n in 1 2 3; do code -X POST -H "$J" --data "$(order PO-$n)" $BASE/orders; done > /dev/null
    page "GET /orders?limit=2" "$BASE/orders?limit=2"
    next=$(grep -o '"next":"[^"]*"' "$tmp/body" | cut -d'"' -f4)
    page "GET ...&cursor=<next>" "$BASE/orders?limit=2&cursor=$next"
    show "GET /orders?limit=0x10" $BASE/orders?limit=0x10
  fi
  stop
  start "$1" small-limit 3706
  show "POST over 64 bytes" -X POST -H "$J" --data "$(order PO-1)" $BASE/orders
  raw
  stop
}
echo '$ bash examples/5.2/lab-a-demo.sh'
run part04 3704
run express 3705
echo "ports after: $(code http://127.0.0.1:3704/health) $(code http://127.0.0.1:3705/health)" \
  "$(code http://127.0.0.1:3706/health) (000: nothing listens)"
