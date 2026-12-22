#!/usr/bin/env bash
# file: examples/4.8/exercises/repeat.sh
# Usage (repository root): bash examples/4.8/exercises/repeat.sh [load]
# Section 4.8.14: the six solution checks, 10 times each; prints the count of PASS
# lines. With "load" one CPU burner per core runs meanwhile (each under timeout 300 and
# stopped by its pid at the end), so a check that depends on timing would show.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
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
E=examples/4.8/exercises
for ex in layers url sample fserr bounded main; do
  pass=0
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if [ "$ex" = main ]; then
      cmd=(bash "$E/ex-main/check-main.sh")
    else
      cmd=(node "$E/ex-$ex/check-$ex.mjs")
    fi
    if timeout 60 "${cmd[@]}" | grep -q '^PASS'; then pass=$((pass + 1)); fi
  done
  echo "ex-$ex: $pass of 10 runs passed"
done
