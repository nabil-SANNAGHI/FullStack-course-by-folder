#!/usr/bin/env bash
# file: examples/5.6/probe-clinic.sh
# WARNING: this script overwrites the saved outputs of clinic in examples/5.6;
# run it to re-save them, then read `git diff`.
# Runs clinic twice; every printed line is the same each run.
# Run from the repository root; each run has a timeout; the server listens on port 0.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.6/clinic.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.6/clinic.mts 2>&1
  } > $out/clinic-output$r.txt
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt \
  && echo "clinic: two runs identical" || echo "clinic: runs differ (above)"
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
