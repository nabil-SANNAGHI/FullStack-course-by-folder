#!/usr/bin/env bash
# file: examples/4.9/lab-b-demo.sh
# Lab B demo (Section 4.9.12). Run from the repository root; it changes into
# acme-orders/. The only port opened is 3681, checked free with curl first. The primary
# is started with `&` and killed by its pid; its workers are found with `pgrep -P`.
# stdout is the deterministic part (pids become P1, P2, ..., the port PORT, times and
# request ids are dropped, a log line is shortened to `level msg key=value ...` and its
# null code or signal is left out); the load lines (numbers that vary) go to $SAMPLES.
# The printed commands are the ones that run (a `# ...` line is a comment: the count or
# the wait the script does between two commands). Usage:
#   SAMPLES=examples/4.9/lab-b-load-samples.txt bash examples/4.9/lab-b-demo.sh
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
case "${SAMPLES:-/}" in /*) ;; *) SAMPLES=$ROOT/$SAMPLES ;; esac
cd "$ROOT/acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
PORT=3681
URL=http://127.0.0.1:$PORT
TOKEN=tok_fake1_abcdefghijklmnop
BODY='{"ref":"A-1","tenantId":"t1","currency":"EUR",
  "lines":[{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}'
D=$(mktemp -d)
P=""
trap '[ -n "$P" ] && kill -9 $(pgrep -P $P) $P 2>/dev/null; rm -rf "$D"' EXIT

norm() { # drop time and request id, number the pids in order of appearance
  sed -E 's/"time":"[^"]*",//; s/,"requestId":"[^"]*"//; s/"port":[0-9]+/"port":PORT/;
          s#"DATA_DIR":"[^"]*"#"DATA_DIR":"<dir>"#; s/"config":\{[^}]*\}/"config":"..."/' |
    awk '{ while (match($0, /"pid":[0-9]+/)) {
             pid = substr($0, RSTART + 6, RLENGTH - 6)
             if (!(pid in n)) n[pid] = ++count
             $0 = substr($0, 1, RSTART - 1) "\"pid\":\"P" n[pid] "\"" substr($0, RSTART + RLENGTH)
           } print }' |
    sed -E '/^\{"level"/{
      s/^\{"level":"([a-z]+)","msg":"([^"]*)",?/\1 \2 /
      s/"([A-Za-z]+)":/\1=/g; s/,(code|signal)=null//g; s/,/ /g; s/[{}"]//g
    }'
}
count() { grep -c "$1" "$2"; }
wait_for() { # file, pattern, minimum count: up to 10 s
  for _ in $(seq 1 100); do [ "$(count "$2" "$1")" -ge "$3" ] && return 0; sleep 0.1; done
  echo "TIMEOUT waiting for $2"; return 1
}
wait_health() { # up to 10 s for the port to answer 200
  for _ in $(seq 1 100); do
    [ "$(curl -s -m 1 -o /dev/null -w '%{http_code}' $URL/health)" = 200 ] && return 0
    sleep 0.1
  done
  echo "TIMEOUT waiting for $URL/health"; return 1
}
start() { # workers, log level: the primary writes to $D/out
  : > $D/out
  env API_TOKEN=$TOKEN PORT=$PORT DATA_DIR=$D/data WORKERS=$1 LOG_LEVEL=$2 \
    node server/bin/serve-cluster.mts > $D/out 2>&1 &
  P=$!
}
stop() { # SIGTERM to the primary, then count which of its workers are still alive
  local kids; kids=$(pgrep -P $P)
  kill $P; for _ in $(seq 1 50); do kill -0 $P 2>/dev/null || break; sleep 0.1; done
  for _ in $(seq 1 50); do
    LEFT=0; for k in $kids; do kill -0 $k 2>/dev/null && LEFT=$((LEFT + 1)); done
    [ $LEFT -eq 0 ] && break; sleep 0.1
  done
  P=""
}

echo "# in acme-orders/ (the script changes into it)"
echo "\$ curl -s -o /dev/null -w '%{http_code}\n' $URL/health"
curl -s -m 2 -o /dev/null -w '%{http_code}\n' $URL/health

echo
echo "\$ PORT=abc API_TOKEN=tok_fake1_abcdefghijklmnop \\"
echo "    node server/bin/serve-cluster.mts; echo \"exit \$?\""
PORT=abc API_TOKEN=$TOKEN timeout 30 node server/bin/serve-cluster.mts 2>&1 | norm
echo "exit ${PIPESTATUS[0]}"

echo
echo "\$ WORKERS=3 PORT=3681 API_TOKEN=tok_fake1_abcdefghijklmnop \\"
echo "    node server/bin/serve-cluster.mts &"
echo '$ PRIMARY=$!'
start 3 info
wait_for $D/out '"msg":"listening"' 3 || exit 1
echo "# wait until the primary's log has $(count '"msg":"listening"' $D/out) listening lines"
echo "\$ BODY='{\"ref\":\"A-1\",\"tenantId\":\"t1\",\"currency\":\"EUR\","
echo "    \"lines\":[{\"sku\":\"MUG\",\"quantity\":1,\"unitPrice\":\"9.50\"}]}'"
echo "\$ curl -s -X POST $URL/orders -H 'content-type: application/json' \\"
echo '    -d "$BODY" -w '"' %{http_code}\\n'"
curl -s -m 3 -X POST $URL/orders -H 'content-type: application/json' \
  -d "$BODY" -w ' %{http_code}\n'
echo "\$ for i in 1 2 3 4 5 6; do curl -s -o /dev/null -w '%{http_code} ' \\"
echo "    --no-keepalive $URL/orders/A-1; done"
for i in 1 2 3 4 5 6; do
  curl -s -m 3 -o /dev/null -w '%{http_code} ' --no-keepalive $URL/orders/A-1
done
echo

echo
echo '$ pgrep -P $PRIMARY | wc -l'
workers=$(pgrep -P $P | sort -n)
echo "$workers" | wc -l
echo '$ kill -9 $(pgrep -P $PRIMARY | sort -n | head -1)'
kill -9 $(echo "$workers" | head -1)
wait_for $D/out '"msg":"worker started"' 4 || exit 1
wait_for $D/out '"msg":"listening"' 4 || exit 1
echo '# wait until the log shows the fourth worker listening, then count again'
echo '$ pgrep -P $PRIMARY | wc -l'
pgrep -P $P | wc -l
echo "# the primary's log, shortened: the killed worker, then its replacement"
norm < $D/out | grep -E '^[a-z]+ (worker started|worker exited|listening) ' |
  sed -n '/worker exited/,$p'
echo '$ kill $PRIMARY'
stop
echo "# the workers still alive afterwards: $LEFT"

echo
echo "# in the repository root"
echo "\$ node examples/4.9/lab-b-policy.mts crash-loop"
cd "$ROOT"
for mode in crash-loop config stop; do
  [ $mode != crash-loop ] && echo && echo "\$ node examples/4.9/lab-b-policy.mts $mode"
  timeout 60 node examples/4.9/lab-b-policy.mts $mode 2>&1 | norm
done
cd acme-orders

# The load lines: one worker, then three; the generator shares the 4 CPUs.
if [ -n "$SAMPLES" ]; then
  : > "$SAMPLES"
  for n in 1 3; do
    start $n warn
    wait_health || exit 1
    line=$(timeout 60 node server/bin/load.mts $URL/health --requests 400 --concurrency 16)
    echo "WORKERS=$n $line" >> "$SAMPLES"
    stop
  done
fi
echo
# A process that was killed a moment ago may still be on its way out: wait up to 3 s.
for _ in $(seq 1 30); do
  [ "$(pgrep -fc 'serve-cluster\.mts|cluster-crasher\.mts')" = 0 ] && break; sleep 0.1
done
echo "left: $(pgrep -fc 'serve-cluster\.mts|cluster-crasher\.mts')"
