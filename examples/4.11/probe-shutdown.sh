#!/usr/bin/env bash
# file: examples/4.11/probe-shutdown.sh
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
