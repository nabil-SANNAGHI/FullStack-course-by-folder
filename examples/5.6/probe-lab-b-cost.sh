#!/usr/bin/env bash
# file: examples/5.6/probe-lab-b-cost.sh
# WARNING: this script overwrites the saved outputs of lab-b-scope-cost (and its -run1
# twin) in examples/5.6; run it to re-save them, then read `git diff`.
# Runs lab-b-scope-cost twice (Section 5.6.12). The order of the median is expected to be
# the same every run; the ratios may differ by a tenth or two, so the diff is printed,
# not asserted. Run from the repository root; each run has a timeout; the variants listen
# on port 0 and the two load runs on the reserved ports 3748 and 3749.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
for r in "" "-run1"; do
  { echo '$ node examples/5.6/lab-b-scope-cost.mts'
    timeout 600 node examples/5.6/lab-b-scope-cost.mts 2>&1
  } > $out/lab-b-scope-cost-output$r.txt
done
diff $out/lab-b-scope-cost-output.txt $out/lab-b-scope-cost-output-run1.txt \
  && echo "lab-b-scope-cost: two runs identical" || echo "lab-b-scope-cost: runs differ (above)"
echo "servers left: $(pgrep -fc '^[^ ]*serve-variant.mjs')"
