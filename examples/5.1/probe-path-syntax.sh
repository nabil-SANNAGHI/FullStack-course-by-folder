#!/usr/bin/env bash
# file: examples/5.1/probe-path-syntax.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.1; run it to re-save them, then read `git diff`.
# Runs paths.mts and params-types.mts twice (Section 5.1.6), type-checks
# broken/wrong.mts (expected to fail) and diffs the runs. Run from the
# repository root. Each program closes its own servers and ends.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.1
for name in paths params-types; do
  for r in "" "-run1"; do
    { echo "\$ node examples/5.1/$name.mts"
      env -u NODE_ENV timeout 30 node $out/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
cat > $out/broken/tsconfig.probe.json <<'JSON'
{
  "extends": "../../../acme-orders/tsconfig.json",
  "include": ["wrong.mts"]
}
JSON
{ echo "\$ npx tsc --noEmit -p examples/5.1/broken/tsconfig.probe.json"
  timeout 120 npx tsc --noEmit -p $out/broken/tsconfig.probe.json 2>&1 \
    | sed 's|^examples/5.1/broken/||' | cut -c1-150
} > $out/params-wrong-output.txt
rm $out/broken/tsconfig.probe.json
pgrep -f '^[^ ]*node .*examples/5.1/' || true   # prints nothing when none is left
