#!/usr/bin/env bash
# file: examples/5.9/probe-patterns.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.9; run it to re-save them, then read `git diff`.
# Runs patterns (Section 5.9.3) twice and diffs the runs. Run from the repository
# root. The service listens on port 0 and is closed by the program; no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/patterns.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/patterns.mts 2>&1
  } > $out/patterns-output$r.txt
done
diff $out/patterns-output.txt $out/patterns-output-run1.txt \
  && echo "patterns: two runs identical" || echo "patterns: runs differ (above)"
