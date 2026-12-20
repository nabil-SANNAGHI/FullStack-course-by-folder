#!/usr/bin/env bash
# file: examples/4.1/exercises/run-all.sh
# Usage (repository root): bash examples/4.1/exercises/run-all.sh [solutions]
# Section 4.1.13: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/4.1/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs (examples/4.1/solutions/solutions-output.txt).
# No servers, no ports; every check bounds its child processes with a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../.." || exit 1
E=examples/4.1/exercises
check() { echo "\$ node $E/ex-$1/check-$1.mjs"; node "$E/ex-$1/check-$1.mjs"; echo "exit $?"; }
echo "node $(node -v), $(nproc) CPUs"
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  for ex in order threads elu slice alert tiers; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in order threads elu slice alert tiers; do check "$ex"; done
echo "\$ node --test examples/4.1/solutions/ex-alert/alert.test.mts   (summary)"
node --test examples/4.1/solutions/ex-alert/alert.test.mts 2>&1 | grep -E '^ℹ (tests|pass|fail) '
echo "\$ UV_THREADPOOL_SIZE=1 node examples/4.1/solutions/ex-threads/threads.mts"
UV_THREADPOOL_SIZE=1 node examples/4.1/solutions/ex-threads/threads.mts
echo "\$ node examples/4.1/solutions/ex-slice/slice.mts 15   (what-if, 3 runs)"
for i in 1 2 3; do node examples/4.1/solutions/ex-slice/slice.mts 15; done
for who in exercises solutions; do
  f=examples/4.1/$who/ex-tiers/tiers.mts
  echo "\$ node --trace-deopt $f | grep -c bailout"
  node --trace-deopt "$f" | grep -c bailout
  echo "\$ node --trace-deopt $f | grep -c 'bailout.*lineTotal'"
  node --trace-deopt "$f" | grep -c 'bailout.*lineTotal'
done
echo "\$ node --trace-deopt $E/ex-tiers/tiers.mts | grep 'bailout.*lineTotal' | reasons"
node --trace-deopt "$E/ex-tiers/tiers.mts" | grep 'bailout.*lineTotal' \
  | grep -oE 'reason: [a-z ]+'
