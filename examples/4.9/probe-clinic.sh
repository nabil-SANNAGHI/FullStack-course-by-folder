#!/usr/bin/env bash
# file: examples/4.9/probe-clinic.sh
# Runs the 4.9.13 clinic case 1 twice (-output.txt and -output-run1.txt, diffed) and
# checks that no sleep is left. Cases 2 to 4 quote runs saved by earlier probes.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
node=$(node -p process.execPath)
for r in "" "-run1"; do
  f=$out/clinic-output$r.txt
  echo "node $($node -v)" > $f
  for mode in broken fixed; do
    echo "\$ node examples/4.9/clinic.mts $mode" >> $f
    timeout 10 $node $out/clinic.mts $mode 2>&1 >> $f
    echo "exit $?" >> $f
  done
  echo "live sleep children left: $(pgrep -fc '^sleep 61$')" >> $f
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt && echo "clinic: runs identical"
