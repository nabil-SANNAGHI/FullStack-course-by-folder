#!/usr/bin/env bash
# file: examples/4.11/exercises/repeat.sh
# Usage (repository root): bash examples/4.11/exercises/repeat.sh [load]
# Section 4.11.14: the six solution checks, 10 times each; prints the count of PASS
# lines. With "load" one CPU burner per core runs meanwhile (each under timeout 300 and
# stopped by its pid at the end), so a check that depends on timing would show.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
export SOLUTION=1
pids=()
stop() { for p in "${pids[@]}"; do kill "$p" 2> /dev/null; done; }
trap stop EXIT
if [ "${1:-}" = "load" ]; then
  for _ in $(seq "$(nproc)"); do
    timeout 300 node -e 'for(;;){}' &
    pids+=($!)
  done
  echo "load: ${#pids[@]} CPU burners"
fi
for ex in exit readyz budget heap steps drainz; do
  pass=0
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    check="examples/4.11/exercises/ex-$ex/check-$ex.mjs"
    if timeout -k 3 60 node "$check" | grep -q '^PASS'; then
      pass=$((pass + 1))
    fi
  done
  echo "ex-$ex: $pass of 10 runs passed"
done
