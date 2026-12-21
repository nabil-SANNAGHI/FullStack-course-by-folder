#!/usr/bin/env bash
# file: examples/4.4/probe-transform.sh
# Runs each transform example twice and diffs the runs. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
for m in flush noflush tostring long many; do
  for r in "" "-run1"; do
    timeout 60 node examples/4.4/lines.mts $m > examples/4.4/lines-$m-output$r.txt 2>&1
  done
  diff examples/4.4/lines-$m-output.txt examples/4.4/lines-$m-output-run1.txt \
    && echo "lines $m: two runs identical"
done
for r in "" "-run1"; do
  timeout 60 node examples/4.4/two-buffers.mts \
    > examples/4.4/two-buffers-output$r.txt 2>&1
done
diff examples/4.4/two-buffers-output.txt examples/4.4/two-buffers-output-run1.txt \
  && echo "two-buffers: two runs identical"
