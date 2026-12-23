#!/usr/bin/env bash
# file: examples/4.6/probe-awaiting.sh
# Runs the 4.6.5 cases twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
a="node examples/4.6/awaited.mts"
declare -A cmd=(
  [once]="for m in once error abort late; do echo \"== \$m\"; $a \$m; done"
  [missed]="for m in missed on; do echo \"== \$m\"; $a \$m; done"
  [exits]="for m in break close loop-error; do echo \"== \$m\"; $a \$m; done"
  [drain]="for m in slow bad; do echo \"== \$m\"; node examples/4.6/drain.mts \$m; done"
  [hwm]="for m in default hwm; do echo \"== \$m\"; node examples/4.6/onhwm.mts \$m; done"
)
for r in "" "-run1"; do
  for k in once missed exits drain hwm; do
    { echo "\$ ${cmd[$k]}"; timeout 60 bash -c "${cmd[$k]}" 2>&1; } \
      > $out/awaiting-$k-output$r.txt
  done
done
for k in once missed exits drain hwm; do
  diff $out/awaiting-$k-output.txt $out/awaiting-$k-output-run1.txt &&
    echo "$k: two runs identical"
done
