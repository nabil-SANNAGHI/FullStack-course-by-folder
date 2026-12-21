#!/usr/bin/env bash
# file: examples/4.2/probe-blockers.sh
# Runs the Section 4.2.2 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for f in cpu-io workers-spin per-iteration culprits; do
  echo "\$ node examples/4.2/$f.mts"
  timeout 60 node examples/4.2/$f.mts
done
for n in 24 26 28; do
  echo "\$ node examples/4.2/regex.mts $n"
  timeout 60 node examples/4.2/regex.mts $n
done
