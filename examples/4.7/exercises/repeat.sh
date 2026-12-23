#!/usr/bin/env bash
# file: examples/4.7/exercises/repeat.sh
# Usage (repository root): bash examples/4.7/exercises/repeat.sh
# Section 4.7.14: the six solution checks, 10 times each; prints the count of PASS lines.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../.." || exit 1
export SOLUTION=1
for ex in body json fetch export limit drain; do
  pass=0
  for i in 1 2 3 4 5 6 7 8 9 10; do
    if timeout 60 node examples/4.7/exercises/ex-$ex/check-$ex.mjs | grep -q '^PASS'; then
      pass=$((pass + 1))
    fi
  done
  echo "ex-$ex: $pass of 10 runs passed"
done
