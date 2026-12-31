#!/usr/bin/env bash
# file: examples/5.7/probe-unit-of-work.sh
# WARNING: overwrites the saved outputs of its examples (and their -run1 twins) in
# examples/5.7. Runs unit-of-work-run and interleave-run with plain node (no server, no
# port, `:memory:` only) and unit-of-work-nest through run-nest-example (Section 5.7.8),
# each twice, and diffs the runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for name in unit-of-work-run interleave-run unit-of-work-nest; do
  for r in "" "-run1"; do
    if [ "$name" = unit-of-work-nest ]; then
      cmd="node scripts/run-nest-example.mjs examples/5.7/$name.mts"
    else
      cmd="node examples/5.7/$name.mts"
    fi
    { echo "\$ $cmd"; timeout 120 $cmd 2>&1; } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical" || echo "$name: runs differ (above)"
done
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
