#!/usr/bin/env bash
# file: examples/4.1/probe-starve-immediate.sh
# Section 4.1.7: how late does the 10 ms timer run beside a self-queuing setImmediate?
# 30 runs, values counted. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "$ node examples/4.1/starve.mts immediate (30 runs, ms counted)"
for i in $(seq 30); do
  timeout 10 node examples/4.1/starve.mts immediate | grep -oE 'ran after [0-9]+' \
    | grep -oE '[0-9]+$'
done | sort -n | uniq -c
