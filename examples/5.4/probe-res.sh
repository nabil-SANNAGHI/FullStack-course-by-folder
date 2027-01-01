#!/usr/bin/env bash
# file: examples/5.4/probe-res.sh
# WARNING: this script overwrites the saved output of res-interceptor.mts (and its -run1
# twin) in examples/5.4. Runs it twice (Section 5.4.5) and diffs the runs. Run from the
# repository root. The app listens on port 0 and closes; each run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.4
name=res-interceptor
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.4/$name.mts"
    timeout 60 node scripts/run-nest-example.mjs examples/5.4/$name.mts 2>&1
  } > $out/$name-output$r.txt
done
diff $out/$name-output.txt $out/$name-output-run1.txt && echo "$name: two runs identical"
pgrep -f '^[^ ]*node .*examples/5.4/' || true   # prints nothing when none is left
