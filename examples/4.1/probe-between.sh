#!/usr/bin/env bash
# file: examples/4.1/probe-between.sh
# Runs the drain-between-callbacks demo and the ES module top-level await demo
# (Section 4.1.7). Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for f in between.mts top.mts top-await.mts; do
  echo "$ node examples/4.1/$f"
  timeout 10 node examples/4.1/$f
done
echo '$ node --input-type=module -e (promise, then nextTick)'
timeout 10 node --input-type=module \
  -e 'Promise.resolve().then(() => console.log("promise")); process.nextTick(() => console.log("nextTick"));'
