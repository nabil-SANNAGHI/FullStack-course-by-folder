#!/usr/bin/env bash
# file: examples/4.8/probe-redact.sh
# Runs the 4.8.7 example twice and diffs the runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo '$ node examples/4.8/redact.mts'
    timeout 60 node examples/4.8/redact.mts 2>&1
  } > $out/redact-output$r.txt
done
diff $out/redact-output.txt $out/redact-output-run1.txt \
  && echo "redact: two runs identical"
