#!/usr/bin/env bash
# file: examples/4.11/exercises/run-all.sh
# Usage (repository root): bash examples/4.11/exercises/run-all.sh [solutions]
# Section 4.11.14: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/4.11/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs. Each check runs under timeout 60, in one
# process, with NODE_OPTIONS unset; servers listen on port 0 only. The last line counts
# processes of the checks still alive. The nvm line is the author's environment.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
E=examples/4.11/exercises
LIST="exit readyz budget heap steps drainz"
check() {
  echo "\$ node $E/ex-$1/check-$1.mjs"
  timeout -k 3 60 node "$E/ex-$1/check-$1.mjs"
  echo "exit $?"
}
echo '$ bash examples/4.11/exercises/run-all.sh'
echo "node $(node -v)"
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  unset SOLUTION
  for ex in $LIST; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in $LIST; do check "$ex"; done
echo "children left alive: $(pgrep -fc '[e]xercises/ex-.*/check-')"
