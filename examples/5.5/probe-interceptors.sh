#!/usr/bin/env bash
# file: examples/5.5/probe-interceptors.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1 twin)
# in examples/5.5; run it to re-save them, then read `git diff`.
# Runs interceptors.mts twice (Section 5.5.7) and diffs the runs. Run from the repository
# root. The app listens on port 0 and closes; each run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.5
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.5/interceptors.mts"
    timeout 60 node scripts/run-nest-example.mjs examples/5.5/interceptors.mts 2>&1
  } > $out/interceptors-output$r.txt
done
diff $out/interceptors-output.txt $out/interceptors-output-run1.txt \
  && echo "interceptors: two runs identical"
pgrep -f '^[^ ]*node .*examples/5.5/' || true   # prints nothing when none is left
