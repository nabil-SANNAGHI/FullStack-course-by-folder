#!/usr/bin/env bash
# file: examples/5.7/probe-driver-errors.sh
# WARNING: overwrites the saved outputs of driver-errors-run (and its -run1 twin) in
# examples/5.7. Runs it twice with plain node (Section 5.7.9; the HTTP server listens on
# port 0, databases are `:memory:` or a removed temporary file) and diffs the runs. Run
# from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for r in "" "-run1"; do
  { echo "\$ node examples/5.7/driver-errors-run.mts"
    timeout 120 node examples/5.7/driver-errors-run.mts 2>&1
  } > $out/driver-errors-run-output$r.txt
done
diff $out/driver-errors-run-output.txt $out/driver-errors-run-output-run1.txt \
  && echo "driver-errors-run: two runs identical" || echo "runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
