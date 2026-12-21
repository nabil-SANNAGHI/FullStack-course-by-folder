#!/usr/bin/env bash
# file: examples/4.1/probe-ticks.sh
# Runs the Section 4.1.7 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for f in ticks.mts ticks.cts top.mts top.cts; do
  echo "$ node examples/4.1/$f"
  timeout 10 node examples/4.1/$f
done
for m in nextTick microtask immediate; do
  echo "$ node examples/4.1/starve.mts $m"
  timeout 10 node examples/4.1/starve.mts $m
done
