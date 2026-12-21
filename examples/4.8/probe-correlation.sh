#!/usr/bin/env bash
# file: examples/4.8/probe-correlation.sh
# Runs the 4.8.6 example twice and diffs the runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo '$ node examples/4.8/log-correlation.mts'
    timeout 60 node examples/4.8/log-correlation.mts 2>&1
  } > $out/log-correlation-output$r.txt
done
diff $out/log-correlation-output.txt $out/log-correlation-output-run1.txt \
  && echo "log-correlation: two runs identical"
