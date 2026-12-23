#!/usr/bin/env bash
# file: examples/4.7/probe-sockets.sh
# Runs the 4.7.2 examples twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
declare -A cmd=(
  [net-basics]="node examples/4.7/net-basics.mts"
  [chunks]="for m in small big; do echo \"== \$m\"; \
node examples/4.7/chunks.mts \$m; done"
  [raw-http]="node examples/4.7/raw-http.mts"
)
for r in "" "-run1"; do
  for k in net-basics chunks raw-http; do
    { echo "\$ ${cmd[$k]}"; timeout 60 bash -c "${cmd[$k]}" 2>&1; } \
      > $out/$k-output$r.txt
  done
done
for k in net-basics chunks raw-http; do
  diff $out/$k-output.txt $out/$k-output-run1.txt && echo "$k: two runs identical"
done
