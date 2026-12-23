#!/usr/bin/env bash
# file: examples/4.7/probe-body-caps.sh
# Runs the two 4.7.4 examples twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for name in body-caps upload-cap; do
  for r in "" "-run1"; do
    { echo "\$ node examples/4.7/$name.mts"
      timeout 60 node examples/4.7/$name.mts 2>&1; } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
