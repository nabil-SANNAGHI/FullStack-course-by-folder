#!/usr/bin/env bash
# file: examples/4.11/probe-shutdown.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs shutdown-order.mts and shutdown-lines-lost.mts twice each (outputs diffed) and
# checks that no example process is left. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11
for r in "" "-run1"; do
  for name in shutdown-order shutdown-lines-lost; do
    { echo "\$ node examples/4.11/$name.mts"
      env -u NODE_OPTIONS timeout 30 node $out/$name.mts
    } > $out/$name-output$r.txt
  done
done
{ echo "leftover example processes:"
  pgrep -f '^[^ ]*node .*examples/4.11/shutdown' || echo "none"
} > $out/shutdown-clean-output.txt
