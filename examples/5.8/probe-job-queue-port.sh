#!/usr/bin/env bash
# file: examples/5.8/probe-job-queue-port.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.8; run it to re-save them, then read `git diff`.
# Runs inline-import and queued-import twice each (Section 5.8.2) and diffs the runs.
# Run from the repository root. Each server listens on port 0; each run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.8
for name in inline-import queued-import; do
  for r in "" "-run1"; do
    { echo "\$ node scripts/run-nest-example.mjs examples/5.8/$name.mts"
      timeout 120 node scripts/run-nest-example.mjs examples/5.8/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical" || echo "$name: runs differ (above)"
done
