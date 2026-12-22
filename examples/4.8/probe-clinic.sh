#!/usr/bin/env bash
# file: examples/4.8/probe-clinic.sh
# Runs the 4.8.13 clinic cases twice (-output.txt and -output-run1.txt, diffed).
# Each run is a child process with a 10 s bound. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
node=$(node -p process.execPath)
for r in "" "-run1"; do
  f=$out/clinic-output$r.txt
  echo "node $($node -v)" > $f
  for mode in coerce-broken coerce-fixed json-broken json-fixed; do
    echo "\$ node examples/4.8/clinic.mts $mode" >> $f
    timeout 10 $node $out/clinic.mts $mode 2>&1 >> $f
    echo "exit $?" >> $f
  done
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt && echo "clinic: runs identical"
