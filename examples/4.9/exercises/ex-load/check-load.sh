#!/usr/bin/env bash
# file: examples/4.9/exercises/ex-load/check-load.sh
# Usage (repository root): bash examples/4.9/exercises/ex-load/check-load.sh
# Solution: SOLUTION=1, same command (checks examples/4.9/solutions/ex-load).
# Exercise 6 (Section 4.9.14): starts the two-worker cluster on port 0, runs the
# driver once against it, prints the driver's one line, stops the cluster by its pid.
# The server ends itself after 50 s and the driver after 40 s (under timeout 60).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../../.." || exit 1
E=examples/4.9/exercises/ex-load
LOAD=$E/load-run.mts
[ "${SOLUTION:-}" = "1" ] && LOAD=examples/4.9/solutions/ex-load/load-run.mts
LOG=$(mktemp)
node "$E/cluster-server.mts" > "$LOG" 2>&1 &
server=$!
cleanup() {
  kill "$server" 2> /dev/null
  for _ in $(seq 50); do kill -0 "$server" 2> /dev/null || break; sleep 0.1; done
  kill -9 "$server" 2> /dev/null
  rm -f "$LOG"
}
trap cleanup EXIT
port=""
for _ in $(seq 100); do
  port=$(sed -n 's/^READY port=\([0-9]*\) workers=2$/\1/p' "$LOG")
  [ -n "$port" ] && break
  sleep 0.1
done
if [ -z "$port" ]; then
  echo "FAIL: the cluster did not start"
  exit 1
fi
timeout 60 node "$E/run-load.mts" "$LOAD" "http://127.0.0.1:$port"
