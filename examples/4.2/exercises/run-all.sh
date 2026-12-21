#!/usr/bin/env bash
# file: examples/4.2/exercises/run-all.sh
# Usage (repository root): bash examples/4.2/exercises/run-all.sh [solutions]
# Section 4.2.13: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/4.2/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs (examples/4.2/solutions/solutions-output.txt).
# No servers, no ports. Every check bounds its children with a timeout; the one that
# allocates 64 MB buffers (transfer) strips NODE_OPTIONS itself and runs alone, because
# the checks run one after the other, never in parallel.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../.." || exit 1
E=examples/4.2/exercises
S=examples/4.2/solutions
check() {
  echo "\$ node $E/ex-$1/check-$1.mjs"
  env -u NODE_OPTIONS timeout 180 node "$E/ex-$1/check-$1.mjs"
  echo "exit $?"
}
echo "node $(node -v), $(nproc) CPUs"
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  for ex in waves clone transfer counter timeout canary; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in waves clone transfer counter timeout canary; do check "$ex"; done
echo "\$ UV_THREADPOOL_SIZE=2 node $E/ex-waves/waves.mts   (job order and times vary)"
env -u NODE_OPTIONS UV_THREADPOOL_SIZE=2 timeout 30 node "$E/ex-waves/waves.mts"
echo "\$ node --test $S/ex-canary/saturated.test.mts   (summary)"
timeout 60 node --test "$S/ex-canary/saturated.test.mts" 2>&1 | grep -E '^ℹ (tests|pass|fail) '
