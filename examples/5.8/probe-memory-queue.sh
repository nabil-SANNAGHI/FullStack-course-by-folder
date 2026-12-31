#!/usr/bin/env bash
# file: examples/5.8/probe-memory-queue.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.8; run it to re-save them, then read `git diff`.
# Runs queue-run and drain-check (on the queue and on the broken variant) twice each
# (Section 5.8.3) and diffs the runs. Run from the repository root. No port, no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.8
run() { # name, command line
  local name=$1; shift
  for r in "" "-run1"; do
    { echo "\$ $*"
      timeout 60 "$@" 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical" || echo "$name: runs differ (above)"
}
run queue-run node examples/5.8/queue-run.mts
run drain-check node examples/5.8/drain-check.mts
run drain-check-broken node examples/5.8/drain-check.mts ./broken/queue-two-counters.mts
