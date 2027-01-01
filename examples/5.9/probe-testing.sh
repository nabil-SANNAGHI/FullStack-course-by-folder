#!/usr/bin/env bash
# file: examples/5.9/probe-testing.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.9; run it to re-save them, then read `git diff`.
# Runs testing (Section 5.9.10) twice and diffs the runs. Run from the repository root.
# Every listener uses port 0 and is closed by the program; no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/testing.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/testing.mts 2>&1
  } > $out/testing-output$r.txt
done
diff $out/testing-output.txt $out/testing-output-run1.txt \
  && echo "testing: two runs identical" || echo "testing: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.9/' || echo "no leftover process"
