#!/usr/bin/env bash
# file: examples/4.9/exercises/run-all.sh
# Usage (repository root): bash examples/4.9/exercises/run-all.sh [solutions]
# Section 4.9.14: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/4.9/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs (examples/4.9/solutions/solutions-output.txt).
# Each check runs under timeout 60; children are made by process.execPath, the cluster
# of exercise 6 listens on port 0. The last line counts children left alive.
# The nvm line below is the author's environment; use any Node 26 instead.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../.." || exit 1
E=examples/4.9/exercises
LIST="exec ipc arg kill budget load"
check() {
  if [ "$1" = load ]; then
    echo "\$ bash $E/ex-load/check-load.sh"
    timeout 60 bash "$E/ex-load/check-load.sh"
  else
    echo "\$ node $E/ex-$1/check-$1.mjs"
    timeout 60 node "$E/ex-$1/check-$1.mjs"
  fi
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
echo "children left alive: $(pgrep -fc '[a]o49-ex|[e]cho-child|[c]luster-server|^sleep 6[12]$')"
