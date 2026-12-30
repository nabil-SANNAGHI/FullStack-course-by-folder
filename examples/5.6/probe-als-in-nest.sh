#!/usr/bin/env bash
# file: examples/5.6/probe-als-in-nest.sh
# WARNING: this script overwrites the saved outputs of als-in-nest (and its -run1 twin)
# in examples/5.6; run it to re-save them, then read `git diff`.
# Runs als-in-nest twice (Section 5.6.7); every printed line is the same each run.
# Run from the repository root; each run has a timeout; the server listens on port 0.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.6/als-in-nest.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.6/als-in-nest.mts 2>&1
  } > $out/als-in-nest-output$r.txt
done
diff $out/als-in-nest-output.txt $out/als-in-nest-output-run1.txt \
  && echo "als-in-nest: two runs identical" || echo "als-in-nest: runs differ (above)"
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
