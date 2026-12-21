#!/usr/bin/env bash
# file: examples/4.4/probe-pipeline-errors.sh
# Runs each mode of life.mts twice and diffs the runs. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
for m in pipe pipe-bare pipeline order finished sink; do
  for r in "" "-run1"; do
    timeout 60 node examples/4.4/life.mts $m > examples/4.4/life-$m-output$r.txt 2>&1
  done
  diff examples/4.4/life-$m-output.txt examples/4.4/life-$m-output-run1.txt \
    && echo "life $m: two runs identical"
done
