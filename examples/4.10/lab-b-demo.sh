#!/usr/bin/env bash
# file: examples/4.10/lab-b-demo.sh
# Lab B's demo (Section 4.10.12): a leaky app and Lab A's diagnostics endpoint in one
# process (ports 3685 and 3686), three bursts of requests, a snapshot after each, and
# the three-snapshot diff; then the same with the fixed variant. All files are in a temp
# folder removed on exit; the token is a fake. It is passed on the curl command line,
# where a real token must never be (any process can read a command line; Section 4.10.10
# keeps its needle out of every command line). Lines starting "sample:" vary between
# runs (sizes, the generic rows of the diff); the others do not. Run from the
# repository root; it needs about 20 s.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
for p in 3685 3686; do
  [ "$(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:$p/)" = 000 ] ||
    { echo "port $p is in use"; exit 1; }
done
WORK=$(mktemp -d)
TOKEN=tok_fake1_labbdemo0123456789
pid=""
stop() { [ -n "$pid" ] && kill "$pid" 2>/dev/null && wait "$pid" 2>/dev/null; pid=""; }
trap 'stop; rm -rf "$WORK"' EXIT
post() { # prints the status and the file name (or the error code) of one snapshot request
  local code
  code=$(curl -s -m 30 -o "$WORK/body" -w '%{http_code}' -X POST \
    -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3686/debug/heapsnapshot)
  echo "POST /debug/heapsnapshot -> $code $(sed -E 's/[0-9]{10,}/<ms>/' "$WORK/body")"
}
burst() { # one load burst against /leak/cache: 500 requests, four at a time
  local out
  out=$(env -u NODE_OPTIONS node server/bin/load.mts \
    http://127.0.0.1:3685/leak/cache --requests 500 --concurrency 4)
  echo "burst $1: $(echo "$out" | grep -o '"failed":[0-9]*')"
}
run() { # $1 = leaky or fixed
  local snaps=$WORK/$1 log=$WORK/$1.log
  echo "== the $1 variant"
  env -u NODE_OPTIONS LEAK_PORT=3685 LEAK_VARIANT=$1 DIAG_ENABLED=true DIAG_PORT=3686 \
    DIAG_TOKEN=$TOKEN SNAPSHOT_DIR=$snaps SNAPSHOT_MIN_INTERVAL_MS=2000 \
    node server/test/fixtures/leaky-server.mts > "$log" 2>&1 &
  pid=$!
  for _ in $(seq 1 50); do
    up=$(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:3685/)
    [ "$up" != 000 ] && break
    sleep 0.2
  done
  burst 1; post; post
  sleep 2.5
  burst 2; post
  sleep 2.5
  burst 3; post
  local files; files=$(ls "$snaps"/heap-*.heapsnapshot | sort)
  modes=$(stat -c %a "$snaps" $files | sort -u | tr '\n' ' ')
  echo "snapshot files: $(echo "$files" | wc -l), modes $modes"
  stat -c 'sample: %s bytes' $files
  echo '$ cd acme-orders && node server/bin/diag-summary.mts diff A B C --min 400'
  # shellcheck disable=SC2086
  table=$(env -u NODE_OPTIONS node server/bin/diag-summary.mts diff $files --min 400)
  # the generic rows (strings, arrays) move by one or two from run to run: samples
  echo "$table" | grep -E '^(grew|QuoteRecord|\(nothing)'
  echo "$table" | sed 's/^/sample: table: /'
  stop
  echo "token in the log: $(grep -c "$TOKEN" "$log" || true) lines of" \
    "$(wc -l < "$log"), diagnostics access lines: $(grep -c 'diag access' "$log")"
}
run leaky
run fixed
echo "left in $WORK before cleanup: $(ls "$WORK" | tr '\n' ' ')"
