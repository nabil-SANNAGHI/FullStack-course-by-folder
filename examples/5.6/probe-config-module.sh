#!/usr/bin/env bash
# file: examples/5.6/probe-config-module.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.6; run it to re-save them, then read `git diff`.
# Runs config-module and config-refuse twice (Section 5.6.2) and diffs the runs. Run from
# the repository root. Each run has a timeout; no server listens. config-refuse ends with
# exit code 2 on purpose: the script appends it as an `exit` line.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
for name in config-module config-refuse; do
  for r in "" "-run1"; do
    { echo "\$ node scripts/run-nest-example.mjs examples/5.6/$name.mts"
      timeout 60 node scripts/run-nest-example.mjs examples/5.6/$name.mts 2>&1
      code=$?
      [ "$name" = config-refuse ] && echo "exit $code"
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
