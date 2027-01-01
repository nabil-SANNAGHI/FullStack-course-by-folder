#!/usr/bin/env bash
# file: examples/5.3/probe-review-fixes.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.3; run it to re-save them, then read `git diff`.
# Chapter 5.3 review fixes F-1, F-2, F-7, F-8: runs three probes twice and diffs the runs. Run
# from the repository root. listen-probe listens on port 0 only; every run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.3
cli="node scripts/run-nest-example.mjs"
for r in "" "-run1"; do
  for name in injectable-probe listen-probe; do
    { echo "\$ $cli examples/5.3/$name.mts"
      timeout 120 $cli examples/5.3/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  { echo "\$ npx tsc -p examples/5.3/configs/tsconfig.no-rootdir.json"
    timeout 120 npx tsc -p examples/5.3/configs/tsconfig.no-rootdir.json 2>&1 \
      | sed -nE "s/^.*(error TS5011: .* is '\.\.'\.).*$/\1/p"
    echo "exit ${PIPESTATUS[0]}"
    echo "\$ ls examples/5.3/hello-app.mjs"
    ls examples/5.3/hello-app.mjs 2>&1
    rm -f examples/5.3/hello-app.mjs   # it emits next to its source
  } > $out/no-rootdir-output$r.txt
  { echo "\$ npx tsc -p examples/5.3/configs/tsconfig.cycle-cjs.json"
    rm -rf examples/dist
    timeout 120 npx tsc -p examples/5.3/configs/tsconfig.cycle-cjs.json 2>&1
    echo "exit $?"
    echo "\$ node examples/dist/cycle-cjs/cycle.cjs"
    timeout 30 node examples/dist/cycle-cjs/cycle.cjs 2>&1 | grep -E "^ReferenceError"
    echo "exit ${PIPESTATUS[0]}"
    rm -rf examples/dist
  } > $out/cycle-cjs-output$r.txt
done
for base in injectable-probe listen-probe no-rootdir cycle-cjs; do
  diff $out/$base-output.txt $out/$base-output-run1.txt &&
    echo "$base: two runs identical"
done
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.3/' || true   # prints nothing when none is left
