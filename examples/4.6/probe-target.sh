#!/usr/bin/env bash
# file: examples/4.6/probe-target.sh
# Runs the 4.6.6 cases twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
declare -A cmd=(
  [once]="node examples/4.6/target.mts once"
  [bridge]="for m in throw reject error; do echo \"== \$m\";"\
" node examples/4.6/target.mts \$m; done"
  [shapes]="node examples/4.6/target.mts shapes"
)
for r in "" "-run1"; do
  for k in once bridge shapes; do
    { echo "\$ ${cmd[$k]}"; timeout 60 bash -c "${cmd[$k]}" 2>&1; } \
      > $out/target-$k-output$r.txt
  done
done
for k in once bridge shapes; do
  diff $out/target-$k-output.txt $out/target-$k-output-run1.txt &&
    echo "$k: two runs identical"
done
