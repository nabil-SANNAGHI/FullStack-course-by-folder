#!/usr/bin/env bash
# file: examples/5.1/probe-router-internals.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.1; run it to re-save them, then read `git diff`.
# Runs route-table.mts and layer-peek.mts twice (Section 5.1.10), saves lines 154-181
# of the installed router's layer.js and its version, and diffs the runs. Run from the
# repository root. Each program ends by itself and opens no server.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.1
for name in route-table layer-peek; do
  for r in "" "-run1"; do
    { echo "\$ node examples/5.1/$name.mts"
      env -u NODE_ENV timeout 30 node $out/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
for r in "" "-run1"; do
  { echo "\$ sed -n '154,181p' node_modules/router/lib/layer.js"
    sed -n '154,181p' node_modules/router/lib/layer.js
  } > $out/layer-excerpt-output$r.txt
done
diff $out/layer-excerpt-output.txt $out/layer-excerpt-output-run1.txt \
  && echo "layer-excerpt: two runs identical"
pgrep -f '^[^ ]*node .*examples/5.1/' || true   # prints nothing when none is left
