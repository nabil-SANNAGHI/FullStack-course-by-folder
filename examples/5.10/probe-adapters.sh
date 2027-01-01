#!/usr/bin/env bash
# file: examples/5.10/probe-adapters.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs adapters (Section 5.10.5) twice and diffs the runs. Run from the repository
# root. Port 0 (never printed); no clock wait.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/adapters.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.10/adapters.mts 2>&1
  } > $out/adapters-output$r.txt
done
diff $out/adapters-output.txt $out/adapters-output-run1.txt \
  && echo "adapters: two runs identical" || echo "adapters: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.10/' || true
