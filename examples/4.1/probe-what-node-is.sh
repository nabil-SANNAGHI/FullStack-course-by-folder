#!/usr/bin/env bash
# file: examples/4.1/probe-what-node-is.sh
# Runs the Section 4.1.2 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "$ node examples/4.1/versions.mts"
node examples/4.1/versions.mts
echo "$ node examples/4.1/threads.mts"
node examples/4.1/threads.mts
echo "$ node examples/4.1/builtins.mts"
node examples/4.1/builtins.mts
for i in 1 2 3; do
  echo "$ node examples/4.1/timing.mts   # run $i"
  node examples/4.1/timing.mts
done
echo "$ node --v8-pool-size=1 examples/4.1/threads.mts"
node --v8-pool-size=1 examples/4.1/threads.mts
