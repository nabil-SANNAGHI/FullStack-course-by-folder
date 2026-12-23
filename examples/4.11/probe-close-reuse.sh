#!/usr/bin/env bash
# file: examples/4.11/probe-close-reuse.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs examples/4.11/close-reuse.mts twice (Section 4.11.3) and diffs the two runs.
# Run from the repository root. A pid of the program is never signalled: it ends itself.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11
for r in "" "-run1"; do
  { echo "\$ node examples/4.11/close-reuse.mts"
    env -u NODE_OPTIONS timeout 30 node $out/close-reuse.mts 2>&1
  } > $out/close-reuse-output$r.txt
done
diff $out/close-reuse-output.txt $out/close-reuse-output-run1.txt \
  && echo "close-reuse: two runs identical"
echo "left: $(pgrep -fc '^[^ ]*node .*examples/4.11/close-reuse' || true)"
