#!/usr/bin/env bash
# file: examples/4.5/probe-watch-glob.sh
# Runs the 4.5.8 examples twice and compares the two outputs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
for r in "" "-run1"; do
  timeout 60 node $out/watch.mts file > $out/watch-file-output$r.txt 2>&1
  timeout 60 node $out/watch.mts folder > $out/watch-folder-output$r.txt 2>&1
  timeout 60 node $out/listing.mts > $out/listing-output$r.txt 2>&1
done
for f in watch-file watch-folder listing; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
