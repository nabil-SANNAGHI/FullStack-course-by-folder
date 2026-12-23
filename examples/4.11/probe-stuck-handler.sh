#!/usr/bin/env bash
# file: examples/4.11/probe-clinic-stuck-handler.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs examples/4.11/clinic-stuck-handler.mts twice (Clinic case 5 (Section 4.11.13)) and diffs the two runs.
# Run from the repository root. The program kills a hung child by pid itself.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11
for r in "" "-run1"; do
  { echo "\$ node examples/4.11/clinic-stuck-handler.mts"
    env -u NODE_OPTIONS timeout 30 node $out/clinic-stuck-handler.mts 2>&1
  } > $out/clinic-stuck-handler-output$r.txt
done
diff $out/clinic-stuck-handler-output.txt $out/clinic-stuck-handler-output-run1.txt \
  && echo "clinic-stuck-handler: two runs identical"
echo "left: $(pgrep -fc '^[^ ]*node .*examples/4.11/clinic-stuck-handler' || true)"
