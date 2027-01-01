#!/usr/bin/env bash
# file: examples/5.7/probe-row-mapper.sh
# WARNING: overwrites row-mapper-output.txt and its -run1 twin in examples/5.7.
# Runs row-mapper-run.mts twice (Section 5.7.7) and diffs the runs. No server, no port:
# the database is `:memory:`. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for r in "" "-run1"; do
  { echo "\$ node examples/5.7/row-mapper-run.mts"
    timeout 120 node examples/5.7/row-mapper-run.mts 2>&1
  } > $out/row-mapper-output$r.txt
done
diff $out/row-mapper-output.txt $out/row-mapper-output-run1.txt \
  && echo "row-mapper: two runs identical" || echo "row-mapper: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
