#!/usr/bin/env bash
# file: examples/4.5/probe-handles.sh
# Runs the 4.5.3 examples twice. The gc output names a random temporary folder, so the
# two gc runs differ in that one word. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
for r in "" "-run1"; do
  timeout 60 node $out/handles.mts count > $out/handles-count-output$r.txt 2>&1
  timeout 60 node --expose-gc $out/handles.mts gc 2>&1 | fold -s -w 88 | sed "s/ *$//" \
    > $out/handles-gc-output$r.txt
  (ulimit -n 256; timeout 60 node $out/handles.mts emfile \
    > $out/handles-emfile-output$r.txt 2>&1)
  timeout 60 node $out/leak-loops.mts > $out/leak-loops-output$r.txt 2>&1
  timeout 60 node $out/fd-baseline.mts > $out/fd-baseline-output$r.txt 2>&1
done
for f in handles-count handles-emfile leak-loops fd-baseline; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
diff <(sed 's|/tmp/handles-[A-Za-z0-9]*|DIR|' $out/handles-gc-output.txt) \
     <(sed 's|/tmp/handles-[A-Za-z0-9]*|DIR|' $out/handles-gc-output-run1.txt) \
  && echo "handles-gc: identical after the folder name"
