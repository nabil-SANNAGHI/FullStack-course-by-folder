#!/usr/bin/env bash
# file: examples/4.6/probe-leaks.sh
# Runs the 4.6.4 cases twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
pid="s/(node:[0-9]*)/(node:PID)/" # the process id varies
for r in "" "-run1"; do
  for m in default limit20 unlimited abort abort5; do
    timeout 30 node $out/leak.mts $m 2>&1 | sed "$pid" | fold -s -w 80 |
      sed "s/ *$//" > $out/leak-$m-output$r.txt
  done
  timeout 30 node --trace-warnings $out/leak.mts default 2>&1 | sed "$pid" \
    | sed "s#file://$PWD/#file://#" | grep -v "internal/modules" \
    | fold -s -w 80 | sed "s/ *$//" \
    > $out/leak-trace-output$r.txt
  for m in leak off; do
    timeout 60 env -u NODE_OPTIONS node --expose-gc $out/leakmem.mts $m \
      > $out/leakmem-$m-output$r.txt 2>&1
  done
done
for f in leak-default leak-limit20 leak-unlimited leak-abort leak-abort5 leak-trace \
  leakmem-leak leakmem-off; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
