#!/usr/bin/env bash
# file: examples/4.5/probe-paths-guard.sh
# Runs the 4.5.7 examples twice and compares the two outputs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
for r in "" "-run1"; do
  timeout 60 node $out/paths.mts > $out/paths-output$r.txt 2>&1
  timeout 60 node $out/guard.mts > $out/guard-output$r.txt 2>&1
done
for f in paths guard; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
