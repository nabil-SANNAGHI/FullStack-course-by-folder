#!/usr/bin/env bash
# file: examples/5.3/probe-decorators.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.3; run it to re-save them, then read `git diff`.
# Section 5.3.3: runs the decorator and build examples twice and diffs the runs. Run from
# the repository root. Nothing listens beyond port 0 inside hello-app; every run has a
# timeout; paths, pids and times are cut or rewritten so the saved files hold none.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.3
cli="node scripts/run-nest-example.mjs"
tsx="npx tsx --tsconfig examples/tsconfig.nest.json"
codes() { grep -oE "error TS[0-9]+|The runtime will invoke.*"; }
for r in "" "-run1"; do
  { echo "\$ $cli examples/5.3/hello-app.mts"
    timeout 120 $cli examples/5.3/hello-app.mts 2>&1
  } > $out/hello-app-output$r.txt
  { echo "\$ $cli examples/5.3/metadata.mts"
    timeout 120 $cli examples/5.3/metadata.mts 2>&1
  } > $out/metadata-output$r.txt
  { for f in decorated param-property; do
      echo "\$ node examples/5.3/broken/$f.mts"
      timeout 30 node $out/broken/$f.mts 2>&1 | grep -E "^(@|SyntaxError)" \
        | sed 's/: TypeScript/:\nTypeScript/'
      echo "exit ${PIPESTATUS[0]}"
    done
  } > $out/node-fails-output$r.txt
  { echo "\$ npx tsc -p examples/tsconfig.nest.build.json"
    rm -rf examples/dist
    timeout 120 npx tsc -p examples/tsconfig.nest.build.json 2>&1; echo "exit $?"
    echo "\$ grep -n \"paramtypes.*Greeting\" examples/dist/5.3/hello-app.mjs"
    grep -n "paramtypes.*Greeting" examples/dist/5.3/hello-app.mjs
    echo "\$ npx tsc -p examples/tsconfig.nest.build.json --noCheck"
    timeout 120 npx tsc -p examples/tsconfig.nest.build.json --noCheck 2>&1; echo "exit $?"
    echo "\$ npx tsc -p examples/5.3/configs/tsconfig.no-rootdir.json"
    timeout 120 npx tsc -p examples/5.3/configs/tsconfig.no-rootdir.json 2>&1 \
      | sed -nE "s/^.*(error TS5011: .* is '\.\.'\.).*$/\1/p"
    rm -f examples/5.3/hello-app.mjs   # this config emits next to its source
    echo "\$ npx tsc -p examples/5.3/configs/tsconfig.standard.json"
    timeout 120 npx tsc -p examples/5.3/configs/tsconfig.standard.json 2>&1 | codes
    rm -rf examples/dist
  } > $out/build-output$r.txt
  { echo "\$ npx tsx examples/5.3/hello-app.mts"
    timeout 60 npx tsx examples/5.3/hello-app.mts 2>&1 | grep -m1 "^TypeError"
    echo "\$ $tsx examples/5.3/hello-app.mts"
    NO_COLOR=1 timeout 60 $tsx examples/5.3/hello-app.mts 2>&1 | grep -v "^    at" \
      | sed -E 's/^\[Nest\].*ERROR /ERROR /'
    echo "\$ $tsx examples/5.3/metadata.mts"
    timeout 60 $tsx examples/5.3/metadata.mts 2>&1
    echo "\$ $tsx examples/5.3/hello-explicit.mts"
    timeout 60 $tsx examples/5.3/hello-explicit.mts 2>&1
  } > $out/tsx-output$r.txt
done
for base in hello-app metadata node-fails build tsx; do
  diff $out/$base-output.txt $out/$base-output-run1.txt && echo "$base: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.3/' || true   # prints nothing when none is left
