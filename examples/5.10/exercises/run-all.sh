#!/usr/bin/env bash
# file: examples/5.10/exercises/run-all.sh
# Usage (repository root): bash examples/5.10/exercises/run-all.sh [solutions]
# Section 5.10.14: runs each starter's check (all must fail), then each solution's check
# (SOLUTION=1). With the argument "solutions" only the second half runs. The files are
# plain TypeScript that Node runs as it is (Section 1.1.4), so nothing is built and
# nothing is written. Each check runs under timeout 60 in one process with NODE_OPTIONS
# unset; no check opens a port, reads a clock or waits for a timer. The last line counts
# the processes of the checks still alive. The nvm line is the author's environment.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
LIST="split ready hooks neutral profile peer"
check() {
  echo "\$ node examples/5.10/exercises/ex-$1/check-$1.mts"
  timeout -k 3 60 node "examples/5.10/exercises/ex-$1/check-$1.mts" 2>&1
  echo "exit $?"
}
echo '$ bash examples/5.10/exercises/run-all.sh'
echo "node $(node -v)"
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  unset SOLUTION
  for ex in $LIST; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in $LIST; do check "$ex"; done
echo "checks left alive: $(pgrep -fc 'node examples/5.10/exercises/ex-.*/check-')"
