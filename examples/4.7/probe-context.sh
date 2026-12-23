#!/usr/bin/env bash
# file: examples/4.7/probe-context.sh
# Runs the 4.7.10 examples twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for r in "" "-run1"; do
  {
    echo "\$ node examples/4.7/context-http.mts"
    timeout 60 node examples/4.7/context-http.mts 2>&1
  } > $out/context-http-output$r.txt
  {
    echo "\$ node examples/4.7/enter-with.mts"
    timeout 60 node examples/4.7/enter-with.mts 2>&1
  } > $out/enter-with-output$r.txt
  {
    echo "\$ node --no-async-context-frame examples/4.7/enter-with.mts"
    timeout 60 node --no-async-context-frame examples/4.7/enter-with.mts 2>&1
  } > $out/enter-with-noframe-output$r.txt
  {
    echo "\$ node examples/4.7/channels.mts"
    timeout 60 node examples/4.7/channels.mts 2>&1
  } > $out/channels-output$r.txt
done
for k in channels context-http enter-with enter-with-noframe; do
  diff $out/$k-output.txt $out/$k-output-run1.txt && echo "$k: two runs identical"
done
