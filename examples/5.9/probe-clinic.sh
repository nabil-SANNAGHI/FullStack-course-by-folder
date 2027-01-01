#!/usr/bin/env bash
# file: examples/5.9/probe-clinic.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.9; run it to re-save them, then read `git diff`.
# Runs clinic (Section 5.9.13) twice and diffs the runs. Run from the repository root.
# Every listener uses port 0 except the one case that collides on purpose, and that
# one's port is the port the program itself just got; nothing prints a port.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/clinic.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/clinic.mts 2>&1
  } > $out/clinic-output$r.txt
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt \
  && echo "clinic: two runs identical" || echo "clinic: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.9/' || echo "no leftover process"
