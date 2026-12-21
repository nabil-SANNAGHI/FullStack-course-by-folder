#!/usr/bin/env bash
# file: examples/4.7/probe-timeouts.sh
# Runs the two 4.7.6 examples (every mode) twice and diffs the runs. Run from the repo
# root. The default-interval mode waits about 30 s per run.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
run() { # name mode
  for r in "" "-run1"; do
    { echo "\$ node examples/4.7/$1.mts $2"
      timeout 60 node examples/4.7/$1.mts $2 2>&1; } > $out/$1-$2-output$r.txt
  done
  diff $out/$1-$2-output.txt $out/$1-$2-output-run1.txt \
    && echo "$1 $2: two runs identical"
}
for mode in defaults slow-headers slow-body idle-keep-alive default-interval; do
  run timeouts $mode
done
for mode in default listener; do run client-error $mode; done
