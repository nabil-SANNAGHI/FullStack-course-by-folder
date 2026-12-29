#!/usr/bin/env bash
# file: examples/5.1/probe-clinic.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.1; run it to re-save them, then read `git diff`.
# Runs clinic-stack.mts, clinic-env.mts (NODE_ENV unset, then production) and a
# DEBUG run twice (stack frames and the absolute `views` path are filtered out) (Section 5.1.13) and diffs the runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.1
for r in "" "-run1"; do
  { echo "\$ node examples/5.1/clinic-stack.mts"
    env -u NODE_ENV timeout 30 node $out/clinic-stack.mts 2>&1
  } > $out/clinic-stack-output$r.txt
  { echo "\$ node examples/5.1/clinic-env.mts"
    env -u NODE_ENV timeout 30 node $out/clinic-env.mts 2>&1 | grep -v '^    at '
    echo "\$ NODE_ENV=production node examples/5.1/clinic-env.mts"
    NODE_ENV=production timeout 30 node $out/clinic-env.mts 2>&1 \
      | grep -v '^    at '
  } > $out/clinic-env-output$r.txt
  { echo "\$ DEBUG='router*,express*' node examples/5.1/clinic-debug.mts"
    env -u NODE_ENV DEBUG_HIDE_DATE=1 DEBUG='router*,express*' timeout 30 \
      node $out/clinic-debug.mts 2>&1 >/dev/null | sed -E 's/ \+[0-9.]+m?s$//' | grep -v '"views"'
  } > $out/clinic-debug-output$r.txt
done
for name in clinic-stack clinic-env clinic-debug; do
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.1/' || true   # prints nothing when none is left
