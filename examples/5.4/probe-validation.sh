#!/usr/bin/env bash
# file: examples/5.4/probe-validation.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.4; run it to re-save them, then read `git diff`.
# Runs schema-pipe, coded-pipe and bind-guard twice (Section 5.4.7) and diffs the runs. Run from the
# repository root. Each app listens on port 0 and closes; each run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.4
for name in schema-pipe coded-pipe bind-guard; do
  for r in "" "-run1"; do
    { echo "\$ node scripts/run-nest-example.mjs examples/5.4/$name.mts"
      timeout 60 node scripts/run-nest-example.mjs examples/5.4/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.4/' || true   # prints nothing when none is left
