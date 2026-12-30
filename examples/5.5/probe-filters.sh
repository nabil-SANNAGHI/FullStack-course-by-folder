#!/usr/bin/env bash
# file: examples/5.5/probe-filters.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.5; run it to re-save them, then read `git diff`.
# Runs filters, filter-order, adapter and unhandled twice (Section 5.5.9) and diffs the
# runs. Run from the repository root. Each app listens on port 0 and closes; each run
# has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.5
for name in filters filter-order adapter unhandled; do
  for r in "" "-run1"; do
    { echo "\$ node scripts/run-nest-example.mjs examples/5.5/$name.mts"
      timeout 60 node scripts/run-nest-example.mjs examples/5.5/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.5/' || true   # prints nothing when none is left
