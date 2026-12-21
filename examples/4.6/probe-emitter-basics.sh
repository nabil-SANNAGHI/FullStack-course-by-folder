#!/usr/bin/env bash
# file: examples/4.6/probe-emitter-basics.sh
# Runs the 4.6.2 examples twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
for name in basics builtin; do
  for r in "" "-run1"; do
    timeout 30 node examples/4.6/$name.mts > examples/4.6/$name-output$r.txt 2>&1
  done
  diff examples/4.6/$name-output.txt examples/4.6/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
