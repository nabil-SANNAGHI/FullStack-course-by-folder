#!/usr/bin/env bash
# file: examples/5.4/probe-clinic.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.4; run it to re-save them, then read `git diff`.
# Section 5.4.13: runs the clinic twice and diffs the runs. Run from the repository
# root. The app listens on port 0 and closes; every run has a timeout; examples/dist is
# removed at the end.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.4
cli="node scripts/run-nest-example.mjs"
for r in "" "-run1"; do
  { echo "\$ $cli examples/5.4/clinic.mts"
    timeout 120 $cli examples/5.4/clinic.mts 2>&1
  } > $out/clinic-output$r.txt
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt && echo "clinic: two runs identical"
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.4/' || true   # prints nothing when none is left
