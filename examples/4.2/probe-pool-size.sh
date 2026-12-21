#!/usr/bin/env bash
# file: examples/4.2/probe-pool-size.sh
# Odd UV_THREADPOOL_SIZE values (Section 4.2.3). Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for value in 2000 0 abc; do
  echo "\$ UV_THREADPOOL_SIZE=$value node examples/4.2/set-size.mts none"
  UV_THREADPOOL_SIZE=$value timeout 60 node examples/4.2/set-size.mts none
done
