#!/usr/bin/env bash
# file: examples/5.8/probe-scheduled-tasks.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1 twin)
# in examples/5.8; run it to re-save them, then read `git diff`.
# Runs scheduled-tasks twice (Section 5.8.5) and diffs the runs. Run from the
# repository root. No port, no clock wait.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.8
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.8/scheduled-tasks.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.8/scheduled-tasks.mts 2>&1
  } > $out/scheduled-tasks-output$r.txt
done
diff $out/scheduled-tasks-output.txt $out/scheduled-tasks-output-run1.txt \
  && echo "scheduled-tasks: two runs identical" || echo "scheduled-tasks: runs differ (above)"
