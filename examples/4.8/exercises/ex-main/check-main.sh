#!/usr/bin/env bash
# file: examples/4.8/exercises/ex-main/check-main.sh
# Usage (repository root): bash examples/4.8/exercises/ex-main/check-main.sh
# Solution: SOLUTION=1, same command (checks examples/4.8/solutions/ex-main).
# Exercise 6 (Section 4.8.14): runs drive-main.mts once per case in a child process,
# prints the shell's `$?` and checks the exit code and the lines it printed.
# Each child runs under timeout 20; the whole script has no server and no port.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd "$(dirname "$0")/../../../.." || exit 1
E=examples/4.8/exercises/ex-main
MAIN=$E/main.mts
[ "${SOLUTION:-}" = "1" ] && MAIN=examples/4.8/solutions/ex-main/main.mts
OUT=$(mktemp)
trap 'rm -f "$OUT"' EXIT
fail=0

# case, expected exit code, then the lines that must appear (fixed strings)
run_case() {
  local name=$1 want=$2
  shift 2
  timeout 20 node "$E/drive-main.mts" "$MAIN" "$name" > "$OUT" 2> /dev/null
  local got=$?
  echo "\$ node drive-main.mts main.mts $name   -> \$? is $got"
  if [ "$got" = "$want" ]; then echo "ok   exit code $want"
  else echo "FAIL exit code $want (got $got)"; fail=1; fi
  for line in "$@"; do
    if grep -qF -- "$line" "$OUT"; then echo "ok   prints: $line"
    else echo "FAIL prints: $line"; fail=1; fi
  done
  local logs
  logs=$(grep -c '^LOG ' "$OUT")
  case $name in
    ok) want_logs=0 ;;
    *) want_logs=1 ;;
  esac
  if [ "$logs" = "$want_logs" ]; then echo "ok   $want_logs LOG line(s)"
  else echo "FAIL $want_logs LOG line(s) (got $logs)"; fail=1; fi
}

run_case ok 0 "RETURNED code=0 written=0" "errors=0"
run_case config 2 "LOG main failed ConfigError" "RETURNED code=2 written=1" \
  "EXIT code=2 errors=1 flushes=1 written=1"
run_case crash 1 "LOG main failed TypeError" "RETURNED code=1 written=1" \
  "EXIT code=1 errors=1 flushes=1 written=1"
run_case sync 1 "LOG main failed RangeError" "RETURNED code=1 written=1"
run_case string 1 "LOG main failed string" "RETURNED code=1 written=1"
run_case late 2 "TIMER ran" "RETURNED code=2 written=1" "EXIT code=2 errors=1"

if [ $fail = 0 ]; then
  echo "PASS: one log line, flushed, exit 2 for a ConfigError and 1 for the rest"
else
  echo "FAIL: catch around main; log once; set exitCode; flush; no process.exit"
  exit 1
fi
