#!/usr/bin/env bash
# file: examples/5.5/probe-pipes.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1 twin)
# in examples/5.5; run it to re-save them, then read `git diff`.
# Runs pipes.mts twice (Section 5.5.8) and diffs the runs. Run from the repository
# root. The app listens on port 0 and closes; each run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.5
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.5/pipes.mts"
    timeout 60 node scripts/run-nest-example.mjs examples/5.5/pipes.mts 2>&1
  } > $out/pipes-output$r.txt
done
diff $out/pipes-output.txt $out/pipes-output-run1.txt \
  && echo "pipes: two runs identical"
pgrep -f '^[^ ]*node .*examples/5.5/' || true   # prints nothing when none is left
