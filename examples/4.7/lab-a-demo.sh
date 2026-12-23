#!/usr/bin/env bash
# file: examples/4.7/lab-a-demo.sh
# One-off demo of the Lab A server on port 3661. Run from the repository root; it
# changes into acme-orders/. From Chapter 4.8 on, serve.mts needs API_TOKEN (a fake
# one is set below) and prints JSON log lines, so the stdout tail differs from the
# saved lab-a-run-output.txt, which is the Chapter 4.7 state.
cd "$(dirname "$0")/../../acme-orders" || exit 1
export API_TOKEN=${API_TOKEN:-tok_fake1_abcdefghijklmnop}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
PORT=3661
echo '$ bash examples/4.7/lab-a-demo.sh'
if curl -s -m 2 -o /dev/null "http://127.0.0.1:$PORT/health"; then
  echo "port $PORT is busy" >&2
  exit 1
fi
TMP=$(mktemp -d)
node server/bin/serve.mts --dir "$TMP/orders" --port $PORT > "$TMP/stdout.txt" &
PID=$!
trap 'kill $PID 2>/dev/null; rm -rf "$TMP"' EXIT
for _ in $(seq 1 50); do
  curl -s -m 1 -o /dev/null "http://127.0.0.1:$PORT/health" && break
  sleep 0.1
done
URL="http://127.0.0.1:$PORT"
show() { # label, curl arguments...
  local label=$1; shift
  local status
  status=$(curl -s -m 5 -D "$TMP/h.txt" -o "$TMP/b.txt" -w '%{http_code}' "$@")
  echo "$label -> $status"
  fold -w 80 "$TMP/b.txt" | sed 's/^/    /'
  [ -n "$(tail -c1 "$TMP/b.txt")" ] && echo # a body without a final newline
  grep -i -E '^(location|x-request-id):' "$TMP/h.txt" | tr -d '\r' \
    | sed -E 's/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/<generated uuid>/; s/^/    /'
}
ORDER='{"ref":"PO-9","tenantId":"t1","currency":"EUR",'
ORDER+='"lines":[{"sku":"MUG","quantity":2,"unitPrice":"9.50"}]}'
show "GET /health" "$URL/health"
show "POST /orders" -H 'x-request-id: demo-1' -d "$ORDER" "$URL/orders"
show "GET /orders/PO-9" "$URL/orders/PO-9"
show "GET /orders/PO-8" "$URL/orders/PO-8"
show "POST /orders (not JSON)" -d '{nope' "$URL/orders"
show "GET /orders/export" "$URL/orders/export"
sleep 0.2
echo "server stdout:"
sed 's/127.0.0.1:[0-9]*/127.0.0.1:PORT/' "$TMP/stdout.txt" | sed 's/^/    /'
