#!/usr/bin/env bash
# file: examples/5.7/probe-sqlite-adapter.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.7; run it to re-save them, then read `git diff`.
# Runs sqlite-adapter-run, sqlite-hazards and probe-sqlite-names.sh twice each (Section
# 5.7.5) and diffs the runs. No server and no port: databases are `:memory:`. Run from the
# repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for r in "" "-run1"; do
  { echo "\$ node examples/5.7/sqlite-adapter-run.mts"
    timeout 120 node examples/5.7/sqlite-adapter-run.mts 2>&1
  } > $out/sqlite-adapter-output$r.txt
  { echo "\$ node examples/5.7/sqlite-hazards.mts"
    timeout 120 node examples/5.7/sqlite-hazards.mts 2>&1
  } > $out/sqlite-hazards-output$r.txt
  bash examples/5.7/probe-sqlite-names.sh > $out/sqlite-names-output$r.txt 2>&1
done
for f in sqlite-adapter sqlite-hazards sqlite-names; do
  diff $out/$f-output.txt $out/$f-output-run1.txt \
    && echo "$f: two runs identical" || echo "$f: runs differ (above)"
done
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
