#!/usr/bin/env bash
# file: examples/4.7/probe-clinic.sh
# Runs the 4.7.13 example twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for r in "" "-run1"; do
  { for m in broken fixed; do
      echo "\$ node examples/4.7/clinic.mts $m"
      timeout 60 node examples/4.7/clinic.mts $m 2>&1
    done; } > $out/clinic-output$r.txt
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt \
  && echo "clinic: two runs identical"
