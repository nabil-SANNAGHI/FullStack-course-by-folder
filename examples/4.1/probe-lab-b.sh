#!/usr/bin/env bash
# file: examples/4.1/probe-lab-b.sh
# Runs the Section 4.1.11 lab on the real project. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v), $(nproc) CPUs"
cd acme-orders
echo "== 1. demo, run twice"
for i in 1 2; do node server/bin/loop-demo.mts; done
echo "== 2. what-if: slices of 25000 quotes"
node server/bin/loop-demo.mts 25000 | grep sliced
echo "== 3. what-if: await sleep(0) between slices of 2500"
node server/bin/loop-demo.mts 2500 sleep0 | grep sliced
echo "== 4. typecheck and tests"
npm run typecheck >/dev/null 2>&1; echo "typecheck exit $?"
npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
echo "== 5. plain node, no tsx"
node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
echo "== 6. loop-probe tests: 18 runs, 6 at a time (stability only)"
ok=0
for batch in 1 2 3; do
  pids=()
  for j in 1 2 3 4 5 6; do
    node --test server/test/loop-probe.test.mts >/dev/null 2>&1 &
    pids+=($!)
  done
  for p in "${pids[@]}"; do wait "$p" && ok=$((ok+1)); done
done
echo "passed $ok of 18"
