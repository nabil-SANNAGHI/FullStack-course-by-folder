#!/usr/bin/env bash
# file: examples/4.2/probe-lab-b.sh
# Runs the Section 4.2.11 lab on the real project. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v), $(nproc) CPUs"
cd acme-orders
echo "== 1. typecheck"
npm run typecheck >/dev/null 2>&1; echo "typecheck exit $?"
echo "== 2. the pool tests, plain node"
node --test server/test/price-pool.test.mts 2>&1 | grep -E '^(✔|✖)|^ℹ (tests|pass|fail) '
echo "== 3. whole suite under npm test"
npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
echo "== 4. server tests, plain node, no tsx"
node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
echo "== 5. the demo: 4 workers, 400000 orders, twice"
for run in 1 2; do
  echo "-- demo run $run"
  timeout 120 node server/bin/price-demo.mts 4 400000
done
echo "== 6. the sizing sweep, one run each"
for n in 1 2 4 8; do
  echo "-- workers $n"
  timeout 120 node server/bin/price-demo.mts "$n" 400000 | grep -E '^(pool|stats)'
done
echo "== 7. what if: batch size, and one batch at a time (4 workers)"
for args in "500" "5000" "50000" "5000 serial"; do
  echo "-- batch $args"
  timeout 120 node server/bin/price-demo.mts 4 400000 $args | grep -E '^pool'
done
echo "== 8. price-pool tests: 18 runs, 6 at a time (stability only)"
ok=0
for batch in 1 2 3; do
  pids=()
  for j in 1 2 3 4 5 6; do
    node --test server/test/price-pool.test.mts >/dev/null 2>&1 &
    pids+=($!)
  done
  for p in "${pids[@]}"; do wait "$p" && ok=$((ok+1)); done
done
echo "passed $ok of 18"
