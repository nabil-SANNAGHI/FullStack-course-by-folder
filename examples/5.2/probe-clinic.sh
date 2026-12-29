#!/usr/bin/env bash
# file: examples/5.2/probe-clinic.sh
# WARNING: this script overwrites the saved output files of its example (and the
# -run1 twin) in examples/5.2; run it to re-save them, then read `git diff`.
# Runs clinic.mts twice (Section 5.2.13) and diffs the runs. Run from the repository
# root. The example uses port 0 and runs under a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.2
for r in "" "-run1"; do
  { echo "\$ node examples/5.2/clinic.mts"
    timeout 60 node $out/clinic.mts 2>&1
  } > $out/clinic-output$r.txt
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt && echo "clinic: two runs identical"
pgrep -f '^[^ ]*node .*examples/5.2/' || true   # prints nothing when none is left
