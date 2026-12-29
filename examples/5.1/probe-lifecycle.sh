#!/usr/bin/env bash
# file: examples/5.1/probe-lifecycle.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.1; run it to re-save them, then read `git diff`.
# Runs lifecycle.mts, async-handlers.mts, headers-sent.mts, abort.mts and
# context-chain.mts twice (Section 5.1.8), then async-handlers-v4.sh twice (it installs
# Express 4.22.3 in a temporary folder), and diffs the runs. Run from the repository
# root. Each program closes its own servers and ends.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.1
for name in lifecycle async-handlers headers-sent abort context-chain; do
  for r in "" "-run1"; do
    { echo "\$ node examples/5.1/$name.mts"
      env -u NODE_ENV timeout 30 node $out/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
for r in "" "-run1"; do
  { echo "\$ bash examples/5.1/async-handlers-v4.sh"
    timeout 200 bash $out/async-handlers-v4.sh 2>&1
  } > $out/async-handlers-v4-output$r.txt
done
diff $out/async-handlers-v4-output.txt $out/async-handlers-v4-output-run1.txt \
  && echo "async-handlers-v4: two runs identical"
pgrep -f '^[^ ]*node .*examples/5.1/' || true   # prints nothing when none is left
