#!/usr/bin/env bash
# file: examples/4.4/probe-cancel.sh
# Runs each mode of abort-generators.mts twice and diffs the runs. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
for m in abort pre stage last map; do
  for r in "" "-run1"; do
    timeout 60 node examples/4.4/abort-generators.mts $m \
      > examples/4.4/abort-$m-output$r.txt 2>&1
  done
  diff examples/4.4/abort-$m-output.txt examples/4.4/abort-$m-output-run1.txt \
    && echo "abort $m: two runs identical"
done
