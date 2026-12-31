#!/usr/bin/env bash
# file: examples/5.8/probe-async-api.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1 twin)
# in examples/5.8; run it to re-save them, then read `git diff`.
# Runs async-api twice (Section 5.8.8) and diffs the runs. Run from the repository
# root. The server listens on port 0 and is closed by the program; no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.8
for r in "" "-run1"; do
  { echo "\$ node examples/5.8/async-api.mts"
    timeout 60 node examples/5.8/async-api.mts 2>&1
  } > $out/async-api-output$r.txt
done
diff $out/async-api-output.txt $out/async-api-output-run1.txt \
  && echo "async-api: two runs identical" || echo "async-api: runs differ (above)"
