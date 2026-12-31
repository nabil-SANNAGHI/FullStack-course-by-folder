#!/usr/bin/env bash
# file: examples/5.8/probe-events.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1 twin)
# in examples/5.8; run it to re-save them, then read `git diff`.
# Runs events twice (Section 5.8.7) and diffs the runs. Run from the repository root.
# No port, no clock wait.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.8
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.8/events.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.8/events.mts 2>&1
  } > $out/events-output$r.txt
done
diff $out/events-output.txt $out/events-output-run1.txt \
  && echo "events: two runs identical" || echo "events: runs differ (above)"
