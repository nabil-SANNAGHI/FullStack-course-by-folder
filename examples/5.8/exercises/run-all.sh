#!/usr/bin/env bash
# file: examples/5.8/exercises/run-all.sh
# Usage (repository root): bash examples/5.8/exercises/run-all.sh [solutions]
# Section 5.8.14: builds the exercises and solutions once in a scratch copy (scratch.sh;
# `tsc --noCheck`, as `npm run build:nest` does: the type check is `npm run
# typecheck:examples`),
# runs each starter's compiled check (all must fail), then each solution's check. With
# the argument "solutions" only the second half runs. Each check runs under timeout 60 in
# one process with NODE_OPTIONS unset; no check opens a port. The last
# line counts the processes of the checks still alive. Nothing is written in the live
# tree. The nvm line is the author's environment.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
source examples/5.8/exercises/scratch.sh
LIST="cap priority renew tick failed-page replay"
make_scratch
trap 'rm -rf "$S"' EXIT
check() {
  echo "\$ node examples/5.8/exercises/ex-$1/check-$1.mjs"
  (cd "$S" && timeout -k 3 60 node --enable-source-maps \
    "$X/exercises/ex-$1/check-$1.mjs" 2>&1; echo "exit $?")
}
echo '$ bash examples/5.8/exercises/run-all.sh'
echo "node $(node -v)"
build --noCheck || { echo "build failed"; exit 1; }
if [ "${1:-}" != "solutions" ]; then
  echo "=== starters (each must fail)"
  unset SOLUTION
  for ex in $LIST; do check "$ex"; done
fi
echo "=== solutions"
export SOLUTION=1
for ex in $LIST; do check "$ex"; done
echo "children left alive: $(pgrep -fc "$S/acme-orders/.exdist")"
