#!/usr/bin/env bash
# file: examples/5.6/probe-resolving-the-tenant.sh
# WARNING: this script overwrites the saved outputs of resolving-the-tenant (and its -run1 twin)
# in examples/5.6; run it to re-save them, then read `git diff`.
# Runs resolving-the-tenant twice; every printed line is the same each run.
# Run from the repository root; each run has a timeout; the server listens on port 0.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.6/resolving-the-tenant.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.6/resolving-the-tenant.mts 2>&1
  } > $out/resolving-the-tenant-output$r.txt
done
diff $out/resolving-the-tenant-output.txt $out/resolving-the-tenant-output-run1.txt \
  && echo "resolving-the-tenant: two runs identical" || echo "resolving-the-tenant: runs differ (above)"
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
