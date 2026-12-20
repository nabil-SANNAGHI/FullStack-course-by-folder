#!/usr/bin/env bash
# file: examples/4.1/probe-libuv.sh
# Runs the Section 4.1.4 examples. Run from the repo root. Linux only.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "$ node examples/4.1/liveness.mts"
node examples/4.1/liveness.mts
echo "$ node examples/4.1/pool.mts"
node examples/4.1/pool.mts
echo "$ UV_THREADPOOL_SIZE=2 node examples/4.1/pool.mts"
UV_THREADPOOL_SIZE=2 node examples/4.1/pool.mts
echo "$ node examples/4.1/unref.mts"
node examples/4.1/unref.mts
echo "$ node examples/4.1/unref.mts unref"
node examples/4.1/unref.mts unref
echo "$ node examples/4.1/net-server.mts (curl / then /file)"
setsid node examples/4.1/net-server.mts & PID=$!
for i in 1 2 3 4 5 6 7 8 9 10; do
  curl -s -m 1 localhost:3601/ >/dev/null && break; sleep 0.3
done
curl -s -m 2 localhost:3601/
curl -s -m 2 localhost:3601/
curl -s -m 2 localhost:3601/file
kill "$PID" 2>/dev/null
