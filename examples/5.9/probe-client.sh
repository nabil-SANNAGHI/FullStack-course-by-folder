#!/usr/bin/env bash
# file: examples/5.9/probe-client.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.9; run it to re-save them, then read `git diff`.
# Runs client (Section 5.9.4) twice and diffs the runs. Run from the repository root.
# The service listens on port 0 and is closed by the program; gates, no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/client.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/client.mts 2>&1
  } > $out/client-output$r.txt
done
diff $out/client-output.txt $out/client-output-run1.txt \
  && echo "client: two runs identical" || echo "client: runs differ (above)"
