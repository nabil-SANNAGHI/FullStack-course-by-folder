#!/usr/bin/env bash
# file: examples/5.10/probe-request-cost.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) and its saved samples in examples/5.10; run it to re-save them, then read
# `git diff`. Runs request-cost (Section 5.10.6) twice. Run from the repository root.
# The output lines never vary and are diffed; the samples (server CPU and client
# throughput) are timing, so they are saved twice and never diffed. Seven child
# servers per run on port 0 (never printed); no clock wait.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
rm -f $out/request-cost-samples.txt $out/request-cost-samples-run1.txt
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/request-cost.mts"
    SAMPLES=$out/request-cost-samples$r.txt timeout 400 \
      node scripts/run-nest-example.mjs examples/5.10/request-cost.mts 2>&1
  } > $out/request-cost-output$r.txt
done
diff $out/request-cost-output.txt $out/request-cost-output-run1.txt \
  && echo "request-cost: two runs identical (samples differ by design)" \
  || echo "request-cost: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/dist/5.10/' || true
