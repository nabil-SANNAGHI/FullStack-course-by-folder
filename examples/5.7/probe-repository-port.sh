#!/usr/bin/env bash
# file: examples/5.7/probe-repository-port.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.7; run it to re-save them, then read `git diff`.
# Runs port-feature twice and type-checks broken/sync-interface.mts (Section 5.7.2;
# expected to fail), then diffs the runs. Run from the repository root. Each run has a
# timeout; no server listens (no port is used).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.7/port-feature.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.7/port-feature.mts 2>&1
  } > $out/port-feature-output$r.txt
done
diff $out/port-feature-output.txt $out/port-feature-output-run1.txt \
  && echo "port-feature: two runs identical" || echo "port-feature: runs differ (above)"
{ echo "\$ npx tsc --noEmit -p examples/5.7/broken/tsconfig.broken.json"
  timeout 120 npx tsc --noEmit -p $out/broken/tsconfig.broken.json 2>&1 \
    | fold -s -w 86 | sed 's/ *$//'
} > $out/sync-interface-output.txt
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
