#!/usr/bin/env bash
# file: examples/4.11/probe-once-twice.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs examples/4.11/once-twice.mts twice (Section 4.11.4) and diffs the two runs.
# Run from the repository root. The child is killed by pid by the program itself if it hangs.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11
for r in "" "-run1"; do
  { echo "\$ node examples/4.11/once-twice.mts"
    env -u NODE_OPTIONS timeout 30 node $out/once-twice.mts 2>&1
  } > $out/once-twice-output$r.txt
done
diff $out/once-twice-output.txt $out/once-twice-output-run1.txt \
  && echo "once-twice: two runs identical"
echo "left: $(pgrep -fc '^[^ ]*node .*examples/4.11/once-twice' || true)"
