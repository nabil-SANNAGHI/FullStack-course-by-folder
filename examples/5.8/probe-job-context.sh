#!/usr/bin/env bash
# file: examples/5.8/probe-job-context.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1 twin)
# in examples/5.8; run it to re-save them, then read `git diff`.
# Runs job-context twice (Section 5.8.4) and diffs the runs. Run from the repository
# root. No port, no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.8
for r in "" "-run1"; do
  { echo "\$ node examples/5.8/job-context.mts"
    timeout 60 node examples/5.8/job-context.mts 2>&1
  } > $out/job-context-output$r.txt
done
diff $out/job-context-output.txt $out/job-context-output-run1.txt \
  && echo "job-context: two runs identical" || echo "job-context: runs differ (above)"
