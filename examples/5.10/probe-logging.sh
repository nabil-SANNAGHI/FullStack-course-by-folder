#!/usr/bin/env bash
# file: examples/5.10/probe-logging.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs logging (Section 5.10.2) twice and diffs the runs. Run from the repository
# root. Each case is a child process of the example; no port, no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/logging.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.10/logging.mts 2>&1
  } > $out/logging-output$r.txt
done
diff $out/logging-output.txt $out/logging-output-run1.txt \
  && echo "logging: two runs identical" || echo "logging: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.10/' || true
