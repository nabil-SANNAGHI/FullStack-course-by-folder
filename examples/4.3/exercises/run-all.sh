#!/usr/bin/env bash
# file: examples/4.3/exercises/run-all.sh
# Usage (repository root): bash examples/4.3/exercises/run-all.sh [solutions]
# Section 4.3.12: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/4.3/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs (examples/4.3/solutions/solutions-output.txt).
# No servers, no ports, no files written. Every child process is bounded by a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../.." || exit 1
E=examples/4.3/exercises
check() {
  echo "\$ node $E/ex-$1/check-$1.mjs"
  timeout 120 node "$E/ex-$1/check-$1.mjs"
  echo "exit $?"
}
echo "node $(node -v)"
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  unset SOLUTION
  for ex in u16 base64url flags chunks u64 checksum; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in u16 base64url flags chunks u64 checksum; do check "$ex"; done
