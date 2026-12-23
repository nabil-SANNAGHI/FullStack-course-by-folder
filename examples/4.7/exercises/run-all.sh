#!/usr/bin/env bash
# file: examples/4.7/exercises/run-all.sh
# Usage (repository root): bash examples/4.7/exercises/run-all.sh [solutions]
# Section 4.7.14: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/4.7/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs (examples/4.7/solutions/solutions-output.txt).
# The nvm line below is the author's environment; use any Node 26 instead.
# Every server listens on port 0 and no port is printed; each check has its own
# unref'd 30 s timer and runs under timeout 60; every server is closed in `finally`.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../.." || exit 1
E=examples/4.7/exercises
LIST="body json fetch export limit drain"
check() {
  echo "\$ node $E/ex-$1/check-$1.mjs"
  timeout 60 node "$E/ex-$1/check-$1.mjs"
  echo "exit $?"
}
echo "node $(node -v)"
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  unset SOLUTION
  for ex in $LIST; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in $LIST; do check "$ex"; done
