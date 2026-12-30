#!/usr/bin/env bash
# file: examples/5.3/probe-testing.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.3; run it to re-save them, then read `git diff`.
# Section 5.3.10: runs the testing examples twice and diffs the runs. Run from the
# repository root. The HTTP test listens on port 0; every run has a timeout; the leak
# example makes and removes its own mktemp-style folder; examples/dist is removed at
# the end. The printed command strips durations (and, for the leak, keeps result lines).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.3
cli="node scripts/run-nest-example.mjs"
strip="sed -E 's/ \\([0-9.]+ms\\)//; /duration_ms/d'"
keep="grep -E '^(✔|✖)|!== |ℹ (tests|pass|fail)' | sed -E 's/ \\([0-9.]+ms\\)//'"
for r in "" "-run1"; do
  { echo "\$ $cli examples/5.3/testing-module.mts \\"
    echo "    | $strip"
    timeout 120 $cli examples/5.3/testing-module.mts 2>&1 | eval "$strip"
  } > $out/testing-module-output$r.txt
  { echo "\$ $cli examples/5.3/testing-missing.mts"
    timeout 120 $cli examples/5.3/testing-missing.mts 2>&1
  } > $out/testing-missing-output$r.txt
  { echo "\$ $cli examples/5.3/real-store-leak.mts \\"
    echo "    | $keep"
    timeout 120 $cli examples/5.3/real-store-leak.mts 2>&1 | eval "$keep"
  } > $out/real-store-leak-output$r.txt
done
for name in testing-module testing-missing real-store-leak; do
  diff $out/$name-output.txt $out/$name-output-run1.txt && echo "$name: two runs identical"
done
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.3/' || true   # prints nothing when none is left
ls /tmp | grep '^leak-' || true
