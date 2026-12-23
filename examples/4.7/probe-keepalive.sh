#!/usr/bin/env bash
# file: examples/4.7/probe-keepalive.sh
# Runs the three 4.7.7 examples twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
declare -A cmd=(
  [keepalive]="node examples/4.7/keepalive.mts"
  [fetch-connections]="for m in sequential paused parallel unread cancelled
do node examples/4.7/fetch-connections.mts \$m; done"
  [close]="node examples/4.7/close.mts"
)
for r in "" "-run1"; do
  for k in keepalive fetch-connections close; do
    { echo "\$ ${cmd[$k]}"; timeout 90 bash -c "${cmd[$k]}" 2>&1; } > $out/$k-output$r.txt
  done
done
for k in keepalive fetch-connections close; do
  diff $out/$k-output.txt $out/$k-output-run1.txt && echo "$k: two runs identical"
done
