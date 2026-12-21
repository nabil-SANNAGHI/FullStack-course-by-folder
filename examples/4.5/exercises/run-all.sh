#!/usr/bin/env bash
# file: examples/4.5/exercises/run-all.sh
# Usage (repository root): bash examples/4.5/exercises/run-all.sh [solutions]
# Section 4.5.14: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/4.5/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs (examples/4.5/solutions/solutions-output.txt).
# The nvm line below is the author's environment; use any Node 26 instead.
# No ports. Exercise 5 starts one child process and kills it by pid; every check
# has its own timer and runs under timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../.." || exit 1
E=examples/4.5/exercises
check() {
  echo "\$ node $E/ex-$1/check-$1.mjs"
  timeout 120 node "$E/ex-$1/check-$1.mjs"
  echo "exit $?"
}
echo "node $(node -v)"
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  unset SOLUTION
  for ex in lines copy append guard lock watch; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in lines copy append guard lock watch; do check "$ex"; done
