#!/usr/bin/env bash
# file: examples/4.1/clinic/flaky-loop.sh
# Runs order-test.mts 40 times per mode and counts exit codes. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for m in broken fixed; do
  pass=0; fail=0
  for i in $(seq 40); do
    if timeout 10 node examples/4.1/clinic/order-test.mts $m >/dev/null 2>&1
    then pass=$((pass + 1)); else fail=$((fail + 1)); fi
  done
  echo "order-test.mts $m: 40 runs, $pass passed, $fail failed"
done
