#!/usr/bin/env bash
# file: examples/5.2/exercises/run-all.sh
# Usage (repository root): bash examples/5.2/exercises/run-all.sh [solutions]
# Section 5.2.14: runs each starter's check (all fail), then each solution's check.
# Output saved: examples/5.2/exercises-output.txt (and -run1.txt); with the argument
# "solutions" only the second half runs. Each check runs under timeout 60, in one
# process, with NODE_OPTIONS unset; servers listen on port 0 only. The last line counts
# processes of the checks still alive. The nvm line is the author's environment.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
E=examples/5.2/exercises
LIST="stack params typed v2 collect midstream"
check() {
  echo "\$ node $E/ex-$1/check-$1.mjs"
  timeout -k 3 60 node "$E/ex-$1/check-$1.mjs"
  echo "exit $?"
}
echo '$ bash examples/5.2/exercises/run-all.sh'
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
