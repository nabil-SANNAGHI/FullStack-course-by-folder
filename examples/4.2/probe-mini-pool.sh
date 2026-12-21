#!/usr/bin/env bash
# file: examples/4.2/probe-mini-pool.sh
# Runs the Section 4.2.9 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "\$ node examples/4.2/mini-pool-demo.mts"
timeout 60 node examples/4.2/mini-pool-demo.mts
echo "\$ node examples/4.2/dead-pool.mts"
timeout 20 node examples/4.2/dead-pool.mts
echo "\$ node examples/4.2/no-close.mts close"
timeout 10 node examples/4.2/no-close.mts close
echo "exit $?"
echo "\$ node examples/4.2/no-close.mts"
timeout 3 node examples/4.2/no-close.mts
echo "exit $?"
