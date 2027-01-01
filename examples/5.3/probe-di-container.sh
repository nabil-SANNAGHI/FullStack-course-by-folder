#!/usr/bin/env bash
# file: examples/5.3/probe-di-container.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.3; run it to re-save them, then read `git diff`.
# Runs by-hand, toy-container, toy-swap and broken/toy-fails twice (Section 5.3.2) and
# diffs the runs. Run from the repository root. Nothing listens; each run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.3
for name in by-hand toy-container toy-swap broken/toy-fails; do
  base=${name##*/}
  for r in "" "-run1"; do
    { echo "\$ node examples/5.3/$name.mts"
      timeout 30 node $out/$name.mts 2>&1
    } > $out/$base-output$r.txt
  done
  diff $out/$base-output.txt $out/$base-output-run1.txt \
    && echo "$base: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.3/' || true   # prints nothing when none is left
