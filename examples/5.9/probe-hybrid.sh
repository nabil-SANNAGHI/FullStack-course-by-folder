#!/usr/bin/env bash
# file: examples/5.9/probe-hybrid.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.9; run it to re-save them, then read `git diff`.
# Runs hybrid (Section 5.9.8) twice and diffs the runs. Run from the repository root.
# The services listen on port 0 and are closed by the program; gates, no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/hybrid.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/hybrid.mts 2>&1
  } > $out/hybrid-output$r.txt
done
diff $out/hybrid-output.txt $out/hybrid-output-run1.txt \
  && echo "hybrid: two runs identical" || echo "hybrid: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.9/' || echo "no leftover process"
