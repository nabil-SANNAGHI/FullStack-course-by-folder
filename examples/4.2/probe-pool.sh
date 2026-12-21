#!/usr/bin/env bash
# file: examples/4.2/probe-pool.sh
# Runs the Section 4.2.3 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for size in 1 2 4 8; do
  echo "\$ UV_THREADPOOL_SIZE=$size node examples/4.2/waves.mts"
  UV_THREADPOOL_SIZE=$size timeout 60 node examples/4.2/waves.mts
done
for size in 1 4; do
  echo "\$ UV_THREADPOOL_SIZE=$size node examples/4.2/gzip-bunch.mts"
  UV_THREADPOOL_SIZE=$size timeout 60 node examples/4.2/gzip-bunch.mts
done
for busy in 0 4; do
  echo "\$ node examples/4.2/starve-pool.mts $busy"
  timeout 60 node examples/4.2/starve-pool.mts $busy
done
echo "\$ UV_THREADPOOL_SIZE=8 node examples/4.2/starve-pool.mts 4"
UV_THREADPOOL_SIZE=8 timeout 60 node examples/4.2/starve-pool.mts 4
echo "\$ node examples/4.2/resolve.mts"
timeout 60 node examples/4.2/resolve.mts
for when in before after; do
  echo "\$ node examples/4.2/set-size.mts $when"
  timeout 60 node examples/4.2/set-size.mts $when
done
echo "\$ UV_THREADPOOL_SIZE=1 node examples/4.2/shared-pool.mts"
UV_THREADPOOL_SIZE=1 timeout 60 node examples/4.2/shared-pool.mts
echo "\$ node examples/4.2/shared-pool.mts"
timeout 60 node examples/4.2/shared-pool.mts
