#!/usr/bin/env bash
# file: examples/5.8/probe-lease.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1 twin)
# in examples/5.8; run it to re-save them, then read `git diff`.
# Runs lease-run twice (Section 5.8.6) and diffs the runs. Run from the repository root.
# No port, no clock wait; it starts two child processes and ends them by pid.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.8
for r in "" "-run1"; do
  { echo "\$ node examples/5.8/lease-run.mts"
    timeout 120 node examples/5.8/lease-run.mts 2>&1
  } > $out/lease-run-output$r.txt
done
diff $out/lease-run-output.txt $out/lease-run-output-run1.txt \
  && echo "lease-run: two runs identical" || echo "lease-run: runs differ (above)"
