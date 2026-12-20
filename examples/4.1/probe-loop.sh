#!/usr/bin/env bash
# file: examples/4.1/probe-loop.sh
# Runs the Section 4.1.8 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "$ node examples/4.1/delay-elu.mts"
timeout 20 node examples/4.1/delay-elu.mts
for m in interval iteration; do
  echo "$ node examples/4.1/per-iter.mts $m"
  timeout 10 node examples/4.1/per-iter.mts $m
done
if curl -s -m 1 localhost:3602/ >/dev/null; then echo "port 3602 busy"; exit 1; fi
echo "$ node examples/4.1/blocked-server.mts"
setsid node examples/4.1/blocked-server.mts &
SERVER=$!
for i in $(seq 50); do
  curl -s -m 1 -o /dev/null localhost:3602/ping && break
  sleep 0.1
done
t() { curl -s -m 5 -o /dev/null -w "%{time_total}" "$@"; }
echo "ping alone: $(t localhost:3602/ping) s"
curl -s -m 5 -o /dev/null localhost:3602/block &
BLOCK=$!
sleep 0.1
echo "ping during block: $(t localhost:3602/ping) s"
timeout 5 tail --pid=$BLOCK -f /dev/null
echo "ping after: $(curl -s -m 5 localhost:3602/ping)"
kill -- -$SERVER 2>/dev/null
sleep 0.3
curl -s -m 1 localhost:3602/ >/dev/null; echo "curl after kill: exit $?"
