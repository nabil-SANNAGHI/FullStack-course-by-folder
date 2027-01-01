#!/usr/bin/env bash
# file: examples/5.3/probe-custom-providers.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.3; run it to re-save them, then read `git diff`.
# Section 5.3.5: runs the custom-provider examples twice and diffs the runs. Run from
# the repository root. Nothing listens; every run has a timeout; nothing is written
# outside examples/ (examples/dist is removed at the end).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.3
cli="node scripts/run-nest-example.mjs"
names="custom-providers async-provider token-kinds token-errors"
for r in "" "-run1"; do
  for name in $names; do
    { echo "\$ $cli examples/5.3/$name.mts"
      timeout 120 $cli examples/5.3/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
done
for name in $names; do
  diff $out/$name-output.txt $out/$name-output-run1.txt && echo "$name: two runs identical"
done
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.3/' || true   # prints nothing when none is left
