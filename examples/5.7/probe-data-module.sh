#!/usr/bin/env bash
# file: examples/5.7/probe-data-module.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.7; run it to re-save them, then read `git diff`.
# Runs data-module-run and token-mixup twice (Section 5.7.3), type-checks
# broken/unknown-adapter.mts (expected to fail), then diffs the runs. Run from the
# repository root. Each run has a timeout; the app listens on port 0.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for name in data-module-run token-mixup; do
  for r in "" "-run1"; do
    { echo "\$ node scripts/run-nest-example.mjs examples/5.7/$name.mts"
      timeout 120 node scripts/run-nest-example.mjs examples/5.7/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical" || echo "$name: runs differ (above)"
done
{ echo "\$ npx tsc --noEmit -p examples/5.7/broken/tsconfig.unknown-adapter.json"
  timeout 120 npx tsc --noEmit -p $out/broken/tsconfig.unknown-adapter.json 2>&1 \
    | fold -s -w 86 | sed 's/ *$//'
} > $out/unknown-adapter-output.txt
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
