#!/usr/bin/env bash
# file: examples/4.6/probe-error-event.sh
# Runs the 4.6.3 cases twice (crashes print the exit code). Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
for r in "" "-run1"; do
  for m in listener string named monitor capture symbol; do
    timeout 30 node $out/errors.mts $m > $out/errors-$m-output$r.txt 2>&1
    echo $? >> $out/errors-$m-output$r.txt
  done
  for m in bare async-plain capture-bare; do
    timeout 30 node $out/errors.mts $m 2>&1 | sed -f examples/4.5/trim.sed \
      > $out/errors-$m-output$r.txt
    echo "exit ${PIPESTATUS[0]}" >> $out/errors-$m-output$r.txt
  done
done
for m in listener string named monitor capture symbol bare async-plain capture-bare; do
  diff $out/errors-$m-output.txt $out/errors-$m-output-run1.txt \
    && echo "$m: two runs identical"
done
