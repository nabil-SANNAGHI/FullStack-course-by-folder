#!/usr/bin/env bash
# file: examples/4.7/probe-drain.sh
# Runs the exercise 6 finding twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for r in "" "-run1"; do
  { echo "\$ node examples/4.7/drain-finding.mts"
    timeout 60 node examples/4.7/drain-finding.mts 2>&1; } > $out/drain-finding-output$r.txt
done
diff $out/drain-finding-output.txt $out/drain-finding-output-run1.txt \
  && echo "drain-finding: two runs identical"
