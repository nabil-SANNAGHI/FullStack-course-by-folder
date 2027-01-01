#!/usr/bin/env bash
# file: examples/5.5/probe-rxjs-minimum.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.5; run it to re-save them, then read `git diff`.
# Runs rxjs-minimum and handler-observable twice (Section 5.5.6) and diffs the runs. Run
# from the repository root. The app listens on port 0 and closes; each run has a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.5
for r in "" "-run1"; do
  { echo "\$ node examples/5.5/rxjs-minimum.mts"
    timeout 60 node examples/5.5/rxjs-minimum.mts 2>&1
  } > $out/rxjs-minimum-output$r.txt
  { echo "\$ node scripts/run-nest-example.mjs examples/5.5/handler-observable.mts"
    timeout 60 node scripts/run-nest-example.mjs examples/5.5/handler-observable.mts 2>&1
  } > $out/handler-observable-output$r.txt
done
for name in rxjs-minimum handler-observable; do
  diff $out/$name-output.txt $out/$name-output-run1.txt && echo "$name: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.5/' || true   # prints nothing when none is left
