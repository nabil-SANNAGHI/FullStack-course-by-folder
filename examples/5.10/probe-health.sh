#!/usr/bin/env bash
# file: examples/5.10/probe-health.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs health (Section 5.10.3) twice and diffs the runs. Run from the repository
# root. One Nest program on port 0 (never printed); no clock wait.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/health.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.10/health.mts 2>&1
  } > $out/health-output$r.txt
done
diff $out/health-output.txt $out/health-output-run1.txt \
  && echo "health: two runs identical" || echo "health: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.10/' || true
