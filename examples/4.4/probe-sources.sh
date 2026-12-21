#!/usr/bin/env bash
# file: examples/4.4/probe-sources.sh
# Runs gzip.mts and sources.mts twice and diffs the runs. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
for f in gzip sources; do
  for r in "" "-run1"; do
    timeout 60 node examples/4.4/$f.mts > examples/4.4/$f-output$r.txt 2>&1
  done
  diff examples/4.4/$f-output.txt examples/4.4/$f-output-run1.txt \
    && echo "$f: two runs identical"
done
