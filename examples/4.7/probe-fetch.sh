#!/usr/bin/env bash
# file: examples/4.7/probe-fetch.sh
# Runs the two 4.7.8 examples twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for r in "" "-run1"; do
  for k in fetch-basics fetch-redirects; do
    {
      echo "\$ node examples/4.7/$k.mts"
      timeout 60 node examples/4.7/$k.mts 2>&1 \
        | sed -E 's/127\.0\.0\.1:[0-9]+/127.0.0.1:PORT/g'
    } > $out/$k-output$r.txt
  done
done
for k in fetch-basics fetch-redirects; do
  diff $out/$k-output.txt $out/$k-output-run1.txt && echo "$k: two runs identical"
done
