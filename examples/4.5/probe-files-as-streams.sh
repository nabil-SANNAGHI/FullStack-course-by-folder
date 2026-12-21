#!/usr/bin/env bash
# file: examples/4.5/probe-files-as-streams.sh
# Runs the 4.5.4 examples twice. The limits example runs without NODE_OPTIONS (it makes
# a 3 GiB sparse file in a temporary folder and removes it). Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
for r in "" "-run1"; do
  for m in chunks crlf split; do
    timeout 60 node $out/readfile.mts $m > $out/readfile-$m-output$r.txt 2>&1
  done
  for m in bare attached pipeline; do
    { timeout 60 node $out/missing-file.mts $m 2>&1 | sed -f $out/trim.sed; \
      echo "exit ${PIPESTATUS[0]}"; } > $out/missing-$m-output$r.txt
  done
  timeout 60 env -u NODE_OPTIONS node $out/readfile-limits.mts \
    > $out/readfile-limits-output$r.txt 2>&1
done
for f in readfile-chunks readfile-crlf readfile-split missing-bare missing-attached \
  missing-pipeline readfile-limits; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
