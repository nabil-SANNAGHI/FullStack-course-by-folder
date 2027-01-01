#!/usr/bin/env bash
# file: examples/5.2/probe-failure-paths.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.2; run it to re-save them, then read `git diff`.
# Runs final-handler.mts (NODE_ENV unset, then production), headers-swallowed.mts,
# callback-throw.mts and declared-length.mts twice (Section 5.2.3) and diffs the runs.
# Run from the repository root. Stderr is dropped. Every wait in the examples is bounded.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.2
for r in "" "-run1"; do
  { echo "\$ node examples/5.2/final-handler.mts"
    env -u NODE_ENV timeout 30 node $out/final-handler.mts 2>/dev/null
    echo "\$ NODE_ENV=production node examples/5.2/final-handler.mts"
    NODE_ENV=production timeout 30 node $out/final-handler.mts 2>/dev/null
  } > $out/final-handler-output$r.txt
done
for name in headers-swallowed callback-throw declared-length; do
  for r in "" "-run1"; do
    { echo "\$ node examples/5.2/$name.mts"
      timeout 30 node $out/$name.mts 2>/dev/null
    } > $out/$name-output$r.txt
  done
done
for name in final-handler headers-swallowed callback-throw declared-length; do
  diff $out/$name-output.txt $out/$name-output-run1.txt && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.2/' || true   # prints nothing when none is left
