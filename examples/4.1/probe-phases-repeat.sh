#!/usr/bin/env bash
# file: examples/4.1/probe-phases-repeat.sh
# Runs phases.mts 30 times and counts each observed order. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
if curl -s -m 1 localhost:3601/ >/dev/null; then echo "port 3601 busy"; exit 1; fi
echo "$ node examples/4.1/phases.mts (30 runs, orders counted)"
for i in $(seq 30); do
  timeout 10 node examples/4.1/phases.mts | tail -n +2 | cut -d: -f1 | tr '\n' ' '
  echo
done | sort | uniq -c | sort -rn
