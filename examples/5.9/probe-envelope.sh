#!/usr/bin/env bash
# file: examples/5.9/probe-envelope.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.9; run it to re-save them, then read `git diff`.
# Runs envelope (Section 5.9.6) twice and diffs the runs. Run from the repository root.
# The service listens on port 0 (twice: here and in a forked child, stopped by the
# program through the pid `fork` returned); no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/envelope.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/envelope.mts 2>&1
  } > $out/envelope-output$r.txt
done
diff $out/envelope-output.txt $out/envelope-output-run1.txt \
  && echo "envelope: two runs identical" || echo "envelope: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.9/' || echo "no leftover process"
