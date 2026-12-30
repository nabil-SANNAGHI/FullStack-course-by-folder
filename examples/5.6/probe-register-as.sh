#!/usr/bin/env bash
# file: examples/5.6/probe-register-as.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.6; run it to re-save them, then read `git diff`.
# Runs register-as twice (Section 5.6.3) and diffs the runs. Run from
# the repository root. Each run has a timeout; no server listens.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
for name in register-as; do
  for r in "" "-run1"; do
    { echo "\$ node scripts/run-nest-example.mjs examples/5.6/$name.mts"
      timeout 60 node scripts/run-nest-example.mjs examples/5.6/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
