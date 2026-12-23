#!/usr/bin/env bash
# file: examples/4.8/lab-b-demo.sh
# Lab B (Section 4.8.12): the real server/bin/serve.mts on port 3671. First two starts
# with a bad configuration (exit 2, names only), then a good start, four requests and
# the JSON lines the server wrote. The 500 needs a failing store: lab-b-500.mts.
# Run from the repository root. The server is stopped by pid; times are masked.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
PORT=3671
URL="http://127.0.0.1:$PORT"
echo '$ bash examples/4.8/lab-b-demo.sh'
if curl -s -m 2 -o /dev/null "$URL/health"; then echo "port $PORT is busy" >&2; exit 1; fi
TMP=$(mktemp -d)
FAKE=tok_fake1_not_a_real_secret
echo '$ env -u API_TOKEN PORT=not-a-port node server/bin/serve.mts'
echo '# API_TOKEN is missing too, so the error names both settings'
env -u API_TOKEN PORT=not-a-port timeout 10 node server/bin/serve.mts 2>&1; echo "exit $?"
echo '# the same start, counting output lines that hold the value not-a-port'
echo '$ env -u API_TOKEN PORT=not-a-port node server/bin/serve.mts 2>&1 \'
echo '    | grep -c not-a-port'
env -u API_TOKEN PORT=not-a-port timeout 10 node server/bin/serve.mts 2>&1 \
  | grep -c not-a-port
echo "\$ API_TOKEN=$FAKE BODY_LIMIT_BYTES=200 \\"
echo '    node server/bin/serve.mts --port 3671'
API_TOKEN=$FAKE BODY_LIMIT_BYTES=200 DATA_DIR="$TMP/orders" \
  node server/bin/serve.mts --port $PORT > "$TMP/stdout.txt" 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null; rm -rf "$TMP"' EXIT
for _ in $(seq 1 50); do # ready when the server has logged "listening"
  grep -q '"listening"' "$TMP/stdout.txt" && break
  sleep 0.1
done
wrapc() { # break a long line after a comma, for print
  awk '{ s = $0
    while (length(s) > 86) {
      n = 0
      for (i = 86; i > 1; i--) if (substr(s, i, 1) == ",") { n = i; break }
      if (n == 0) break
      print substr(s, 1, n); s = "  " substr(s, n + 1)
    }
    print s }'
}
show() { # label, curl arguments...
  local label=$1; shift
  local status
  status=$(curl -s -m 5 -o "$TMP/b.txt" -w '%{http_code}' "$@")
  echo "$label -> $status $(cat "$TMP/b.txt")" | wrapc
}
ORDER='{"ref":"PO-9","tenantId":"t1","currency":"EUR",'
ORDER+='"lines":[{"sku":"MUG","quantity":2,"unitPrice":"9.50"}]}'
H=(-H 'x-tenant-id: acme')
show "POST /orders (good)" "${H[@]}" -H 'x-request-id: demo-ok' \
  -d "$ORDER" "$URL/orders"
show "POST /orders (not JSON)" "${H[@]}" -H 'x-request-id: demo-bad' \
  -d '{nope' "$URL/orders"
show "GET /orders/PO-8" "${H[@]}" -H 'x-request-id: demo-404' "$URL/orders/PO-8"
show "POST /orders (over cap)" "${H[@]}" -H 'x-request-id: demo-big' \
  -d "$(printf 'x%.0s' $(seq 1 400))" "$URL/orders"
sleep 0.3
echo "server stdout (time and port masked; wrapped at commas for print):"
sed -E 's/"time":"[^"]*"/"time":"T"/; s/"port":[0-9]+/"port":PORT/;
  s#"DATA_DIR":"[^"]*"#"DATA_DIR":"<tmp>"#' "$TMP/stdout.txt" | wrapc
kill $PID 2>/dev/null
echo '$ node examples/4.8/lab-b-500.mts'
cd .. && timeout 30 node examples/4.8/lab-b-500.mts | wrapc; echo "exit ${PIPESTATUS[0]}"
