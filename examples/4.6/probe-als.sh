#!/usr/bin/env bash
# file: examples/4.6/probe-als.sh
# Runs the 4.6.7 cases twice, default and --no-async-context-frame, and diffs the runs.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
modes="impl table worker thenable"
declare -A cmd=(
  [run]="node examples/4.6/als-run.mts"
  [default]="node examples/4.6/propagation.mts $modes"
  [flag]="node --no-async-context-frame examples/4.6/propagation.mts $modes"
)
for r in "" "-run1"; do
  for k in run default flag; do
    f=$out/als-$k-output$r.txt
    { echo "\$ ${cmd[$k]}"; timeout 60 bash -c "${cmd[$k]}" 2>&1; } > $f
  done
done
for k in run default flag; do
  diff $out/als-$k-output.txt $out/als-$k-output-run1.txt && echo "$k: two runs identical"
done
