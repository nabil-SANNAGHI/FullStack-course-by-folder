#!/usr/bin/env bash
# file: examples/4.7/probe-drain.sh
# Runs the exercise 6 finding (both modes) twice and diffs the runs. Run from the repo
# root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for r in "" "-run1"; do
  { echo "\$ node examples/4.7/drain-finding.mts"
    timeout 60 node examples/4.7/drain-finding.mts 2>&1
  } > $out/drain-finding-output$r.txt
  { echo "\$ node examples/4.7/drain-finding.mts head"
    timeout 60 node examples/4.7/drain-finding.mts head 2>&1
  } > $out/drain-finding-head-output$r.txt
done
for k in drain-finding drain-finding-head; do
  diff $out/$k-output.txt $out/$k-output-run1.txt && echo "$k: two runs identical"
done
