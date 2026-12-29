#!/usr/bin/env bash
# file: examples/5.1/probe-routers-routes.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.1; run it to re-save them, then read `git diff`.
# Runs router-routes.mts, route-order.mts, methods.mts and strictness.mts twice
# (Section 5.1.5) and diffs the runs. Run from the repository root. Each program closes
# its own servers.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.1
for name in router-routes route-order methods strictness; do
  for r in "" "-run1"; do
    { echo "\$ node examples/5.1/$name.mts"
      env -u NODE_ENV timeout 30 node $out/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.1/' || true   # prints nothing when none is left
