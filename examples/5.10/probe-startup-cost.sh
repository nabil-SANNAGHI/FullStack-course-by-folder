#!/usr/bin/env bash
# file: examples/5.10/probe-startup-cost.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) and its saved samples in examples/5.10; run it to re-save them, then read
# `git diff`. Runs startup-cost (Section 5.10.7) twice. Run from the repository root.
# The output lines never vary and are diffed; the samples (boot and import times,
# profile shares) are timing, so they are saved twice and never diffed. Children
# only: no port is opened; no clock wait; the profile folder is removed by the example.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
rm -f $out/startup-cost-samples.txt $out/startup-cost-samples-run1.txt
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/startup-cost.mts"
    SAMPLES=$out/startup-cost-samples$r.txt timeout 400 \
      node scripts/run-nest-example.mjs examples/5.10/startup-cost.mts 2>&1
  } > $out/startup-cost-output$r.txt
done
diff $out/startup-cost-output.txt $out/startup-cost-output-run1.txt \
  && echo "startup-cost: two runs identical (samples differ by design)" \
  || echo "startup-cost: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/dist/5.10/' || true
