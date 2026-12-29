#!/usr/bin/env bash
# file: examples/5.2/probe-validation.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.2; run it to re-save them, then read `git diff`.
# Runs validate-basic.mts, generics-lie.mts, replace-query.mts and typed-request.mts
# twice (Section 5.2.5), type-checks broken/wrong-typed.mts (expected to fail) and
# diffs the runs. Run from the repository root. Every example uses port 0 and runs
# under a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.2
for name in validate-basic generics-lie replace-query typed-request; do
  for r in "" "-run1"; do
    { echo "\$ node examples/5.2/$name.mts"
      timeout 30 node $out/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
{ echo "\$ npx tsc --noEmit -p examples/5.2/broken/tsconfig.broken.json"
  timeout 120 npx tsc --noEmit -p $out/broken/tsconfig.broken.json 2>&1 | fold -s -w 86 | sed 's/ *$//'
} > $out/typed-request-wrong-output.txt
pgrep -f '^[^ ]*node .*examples/5.2/' || true   # prints nothing when none is left
