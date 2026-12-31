#!/usr/bin/env bash
# file: examples/5.8/probe-clinic.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.8; run it to re-save them, then read `git diff`.
# Starts a throwaway redis-server on a free port (a temp folder, no persistence), runs the
# BullMQ examples of Section 5.8.13 twice each, diffs the runs, and stops ONLY the server
# it started, by pid. Run from the repository root. npm test never runs this.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
source examples/5.8/plan-probes/redis-throwaway.sh
out=examples/5.8
start_redis
trap stop_redis EXIT
run() { # name, command line
  local name=$1; shift
  for r in "" "-run1"; do
    { echo "\$ $*"
      timeout 90 "$@" 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical" || echo "$name: runs differ (above)"
}
run clinic node examples/5.8/clinic.mts
run clinic-nest node scripts/run-nest-example.mjs examples/5.8/clinic-nest.mts
pgrep -f '^[^ ]*node .*examples/5.8/' || true
