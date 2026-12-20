#!/usr/bin/env bash
# file: examples/4.1/probe-immediate.sh
# Runs the Section 4.1.6 examples and counts the first line of 40 runs each.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for f in race.mts race.cts race-io.mts; do
  echo "$ node examples/4.1/$f (once)"
  timeout 10 node examples/4.1/$f
done
echo "$ node examples/4.1/chunk.mts"
timeout 10 node examples/4.1/chunk.mts
for f in race.mts race.cts race-io.mts; do
  echo "$ node examples/4.1/$f (40 runs, first line counted)"
  for i in $(seq 40); do timeout 10 node examples/4.1/$f | head -n 1; done \
    | sort | uniq -c | sort -rn
done
