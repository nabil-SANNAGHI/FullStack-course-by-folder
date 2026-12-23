#!/usr/bin/env bash
# file: examples/4.11/signal-exit.sh
# Starts signal-child.mts, sends it a signal and prints the shell's $? (status).
# Bounded: waits at most 5 s for "up"; the trap kills the child by pid. Run from the
# repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
pid=""
trap '[ -n "$pid" ] && kill -KILL "$pid" 2>/dev/null; rm -rf "$dir"' EXIT
echo '$ bash examples/4.11/signal-exit.sh'
try() {
  node examples/4.11/signal-child.mts "$1" > "$dir/out" &
  pid=$!
  for _ in $(seq 50); do grep -q '^up$' "$dir/out" && break; sleep 0.1; done
  kill -"$2" "$pid"
  { wait "$pid"; } 2>/dev/null
  status=$?
  pid=""
  echo "$1 + $2 -> status $status"
  sed 's/^/  /' "$dir/out"
}
try none TERM
try handler TERM
try none KILL
