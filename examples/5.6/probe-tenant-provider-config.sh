#!/usr/bin/env bash
# file: examples/5.6/probe-tenant-provider-config.sh
# WARNING: this script overwrites the saved outputs of tenant-provider-config 
# in examples/5.6; run it to re-save them, then read `git diff`.
# Runs tenant-provider-config twice; every printed line is the same each run.
# Run from the repository root; each run has a timeout; the server listens on port 0.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.6/tenant-provider-config.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.6/tenant-provider-config.mts 2>&1
  } > $out/tenant-provider-config-output$r.txt
done
diff $out/tenant-provider-config-output.txt $out/tenant-provider-config-output-run1.txt \
  && echo "tenant-provider-config: two runs identical" || echo "tenant-provider-config: runs differ (above)"
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
