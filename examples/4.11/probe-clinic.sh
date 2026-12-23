#!/usr/bin/env bash
# file: examples/4.11/probe-clinic.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs case 4 of the 4.11.13 clinic (clinic-probe-stall.mts, probe timeout 200 ms and
# 10000 ms, ports 3693 and 3694) twice, and checks that no process, no temp folder and
# no .heapsnapshot file is left. Cases 1 to 3 reuse the saved Docker runs of 4.11.7
# and 4.11.8 and the saved probe run of 4.11.6. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11
for r in "" "-run1"; do
  { for t in 200 10000; do
      echo "\$ node examples/4.11/clinic-probe-stall.mts $t"
      timeout 90 node $out/clinic-probe-stall.mts $t
    done
  } > $out/clinic-stall-output$r.txt
  { for t in 200 10000; do
      timeout 90 node $out/clinic-probe-stall.mts $t --samples | grep 'worst streak'
    done
  } > $out/clinic-stall-samples$r.txt
done
leftovers=$out/clinic-leftovers-output.txt
echo "\$ pgrep -f 'clinic-probe-stall'; ls -d /tmp/stall-*; find . -name '*.heapsnapshot'" \
  > $leftovers
{ pgrep -f 'clinic-probe-stall' || echo "no process left"
  ls -d /tmp/stall-* 2>/dev/null || echo "no temp folder left"
  find . -name '*.heapsnapshot' -not -path './node_modules/*' | grep . \
    || echo "no .heapsnapshot file"; } >> $leftovers
cp $leftovers $out/clinic-leftovers-output-run1.txt
