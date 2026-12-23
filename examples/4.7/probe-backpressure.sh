#!/usr/bin/env bash
# file: examples/4.7/probe-backpressure.sh
# Runs the two 4.7.5 examples twice (each mode in its own process) and diffs the runs.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for mode in honour naive; do
  for r in "" "-run1"; do
    { echo "\$ env -u NODE_OPTIONS node examples/4.7/backpressure.mts $mode"
      env -u NODE_OPTIONS timeout 60 node examples/4.7/backpressure.mts $mode 2>&1; \
    } > $out/backpressure-$mode-output$r.txt
  done
  diff $out/backpressure-$mode-output.txt $out/backpressure-$mode-output-run1.txt \
    && echo "backpressure $mode: two runs identical"
done
for r in "" "-run1"; do
  { echo "\$ node examples/4.7/client-leaves.mts"
    timeout 60 node examples/4.7/client-leaves.mts 2>&1
  } > $out/client-leaves-output$r.txt
done
diff $out/client-leaves-output.txt $out/client-leaves-output-run1.txt \
  && echo "client-leaves: two runs identical"
