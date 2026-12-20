#!/usr/bin/env bash
# file: examples/4.1/clinic/probe-clinic.sh
# Runs the four Section 4.1.12 cases. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for p in 3603 3604; do
  if curl -s -m 1 -o /dev/null localhost:$p/; then echo "port $p busy"; exit 1; fi
done
t() { curl -s -m 5 -o /dev/null -w "%{time_total}" "$@"; }

case_a() { # $1 mode, $2 port
  echo "$ node examples/4.1/clinic/warmup-server.mts $1 $2"
  setsid node examples/4.1/clinic/warmup-server.mts $1 $2 &
  local server=$!
  for i in $(seq 50); do
    curl -s -m 1 -o /dev/null localhost:$2/ping && break
    sleep 0.1
  done
  echo "ping alone: $(t localhost:$2/ping) s"
  curl -s -m 5 -o /dev/null localhost:$2/warmup &
  local warm=$!
  sleep 0.1
  echo "ping during warm-up: $(t localhost:$2/ping) s"
  timeout 5 tail --pid=$warm -f /dev/null
  echo "stats: $(curl -s -m 5 localhost:$2/stats)"
  kill $server 2>/dev/null
  sleep 0.3
  curl -s -m 1 -o /dev/null localhost:$2/; echo "curl after kill: exit $?"
}
echo "== case a: nextTick polling in a handler"
case_a tick 3603
echo "== case a fixed: setImmediate polling"
case_a immediate 3604

echo "== case b: order assertion"
bash examples/4.1/clinic/flaky-loop.sh | tail -n +2

echo "== case c: window that starts at reset()"
for g in 0 30; do
  echo "$ node examples/4.1/clinic/reset-window.mts $g"
  timeout 10 node examples/4.1/clinic/reset-window.mts $g
done

echo "== case d: stray setInterval"
for m in broken fixed; do
  echo "$ node examples/4.1/clinic/stray-interval.mts $m"
  timeout 3 node examples/4.1/clinic/stray-interval.mts $m
  echo "exit code: $?"
done
