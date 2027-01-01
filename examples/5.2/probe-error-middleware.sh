#!/usr/bin/env bash
# file: examples/5.2/probe-error-middleware.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.2; run it to re-save them, then read `git diff`.
# Runs error-arity.mts, throw-or-next.mts and error-layer.mts twice (Section 5.2.2)
# and diffs the runs. Run from the repository root. Stderr is dropped: Express's
# default final handler logs each error there with file paths (Section 5.2.3).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.2
for name in error-arity throw-or-next error-layer; do
  for r in "" "-run1"; do
    { echo "\$ node examples/5.2/$name.mts"
      env -u NODE_ENV timeout 30 node $out/$name.mts 2>/dev/null
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.2/' || true   # prints nothing when none is left
