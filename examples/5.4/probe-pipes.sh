#!/usr/bin/env bash
# file: examples/5.4/probe-pipes.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.4; run it to re-save them, then read `git diff`.
# Runs parse-pipes, limit-compare and error-shapes twice (Section 5.4.9) and diffs the
# runs. Run from the repository root. Each app listens on port 0 and closes; each run
# has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.4
for name in parse-pipes limit-compare error-shapes; do
  for r in "" "-run1"; do
    { echo "\$ node scripts/run-nest-example.mjs examples/5.4/$name.mts"
      timeout 60 node scripts/run-nest-example.mjs examples/5.4/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.4/' || true   # prints nothing when none is left
