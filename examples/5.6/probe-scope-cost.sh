#!/usr/bin/env bash
# file: examples/5.6/probe-scope-cost.sh
# WARNING: this script overwrites the saved outputs of scope-cost in examples/5.6: the
# first (scope-cost-output.txt) and the -run1, -run2 and -run3 repeats; pass the suffixes
# to re-save only some (the chapter review's fix pass saved -run2 and -run3 alone:
# `bash examples/5.6/probe-scope-cost.sh -run2 -run3`).
# Runs scope-cost four times (Section 5.6.6). The counts are the same every run; the
# timing lines may differ between runs, so the diffs are printed, not asserted. Run from
# the repository root; each run has a timeout; the server listens on port 0.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6
suffixes=("$@")
[ ${#suffixes[@]} -gt 0 ] || suffixes=("" "-run1" "-run2" "-run3")
for r in "${suffixes[@]}"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.6/scope-cost.mts"
    timeout 300 node scripts/run-nest-example.mjs examples/5.6/scope-cost.mts 2>&1
  } > $out/scope-cost-output$r.txt
done
for r in "${suffixes[@]}"; do
  [ -n "$r" ] || continue
  diff $out/scope-cost-output.txt $out/scope-cost-output$r.txt \
    && echo "scope-cost$r: identical to the first run" \
    || echo "scope-cost$r: differs from the first run (above)"
done
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
