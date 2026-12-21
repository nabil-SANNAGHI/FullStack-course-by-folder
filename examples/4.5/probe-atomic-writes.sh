#!/usr/bin/env bash
# file: examples/4.5/probe-atomic-writes.sh
# Runs the 4.5.5 examples twice. Counts of bad reads and the fsync times vary by run
# (samples); everything else is compared. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
for r in "" "-run1"; do
  for m in lost-update append access-race; do
    timeout 60 node $out/races.mts $m > $out/races-$m-output$r.txt 2>&1
  done
  for m in crash-direct crash-temp complete exdev dirsync; do
    timeout 60 node $out/atomic.mts $m > $out/atomic-$m-output$r.txt 2>&1
  done
  for m in direct atomic; do
    timeout 120 node $out/reader.mts $m > $out/reader-$m-output$r.txt 2>&1
  done
  timeout 60 node $out/fsync-cost.mts > $out/fsync-cost-output$r.txt 2>&1
done
for f in races-lost-update races-append races-access-race atomic-crash-direct \
  atomic-crash-temp atomic-complete atomic-exdev atomic-dirsync; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
echo "sampled (differ by run: read counts, ms):"
head -v -n 5 $out/reader-direct-output.txt $out/reader-atomic-output.txt \
  $out/reader-atomic-output-run1.txt $out/reader-direct-output-run1.txt \
  $out/fsync-cost-output.txt $out/fsync-cost-output-run1.txt
