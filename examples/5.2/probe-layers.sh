#!/usr/bin/env bash
# file: examples/5.2/probe-layers.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.2; run it to re-save them, then read `git diff`.
# Runs same-answers.mts, grow.mts and broken/service-reads-req.mts twice (Section
# 5.2.6), saves the two grep checks of examples/5.2/layers and diffs the runs. Run
# from the repository root. Every example uses port 0 and runs under a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.2
for name in same-answers grow broken/service-reads-req; do
  base=${name##*/}
  for r in "" "-run1"; do
    { echo "\$ node examples/5.2/$name.mts"
      timeout 30 node $out/$name.mts 2>&1
    } > $out/$base-output$r.txt
  done
  diff $out/$base-output.txt $out/$base-output-run1.txt \
    && echo "$base: two runs identical"
done
{ echo "\$ grep -c 'from \"express\"' examples/5.2/layers/orders/*.mts"
  grep -c 'from "express"' $out/layers/orders/*.mts
} > $out/layers-express-output.txt
{ echo "\$ grep -lE 'Request|Response' examples/5.2/layers/orders/*.mts"
  grep -lE 'Request|Response' $out/layers/orders/*.mts
} > $out/layers-req-output.txt
pgrep -f '^[^ ]*node .*examples/5.2/' || true   # prints nothing when none is left
