#!/usr/bin/env bash
# file: examples/5.10/probe-shutdown.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs shutdown (Section 5.10.4) twice and diffs the runs. Run from the repository
# root. Nine child processes per run, each sent a real SIGTERM by the pid `spawn`
# returned; port 0 (never printed); no clock wait.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/shutdown.mts"
    timeout 300 node scripts/run-nest-example.mjs examples/5.10/shutdown.mts 2>&1
  } > $out/shutdown-output$r.txt
done
diff $out/shutdown-output.txt $out/shutdown-output-run1.txt \
  && echo "shutdown: two runs identical" || echo "shutdown: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.10/' || true
