#!/usr/bin/env bash
# file: examples/5.2/probe-testing.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.2; run it to re-save them, then read `git diff`.
# Runs the three test files of Section 5.2.9 (testing/no-server.test.mts,
# testing/with-server.test.mts, broken/stub-lies.test.mts; durations removed) and
# no-socket.mts twice and diffs the runs. Run from the repository root. Every server
# uses port 0 and every run a timeout.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.2
keep() {
  sed -E 's/ \([0-9.]+ms\)//' | awk '
    /^✖ failing tests/ { show = 1; next }
    !show && /^(✔|✖|ℹ (tests|pass|fail) )/ { print; next }
    show && /generatedMessage/ { skip = 1 }
    show && /^test at/ { skip = 0; next }
    show && !skip && !/^ +at / && !/^ *$/ { print }'
}
for r in "" "-run1"; do
  for name in testing/no-server testing/with-server broken/stub-lies; do
    base=${name##*/}
    { echo "\$ node --test examples/5.2/$name.test.mts"
      timeout 60 node --test $out/$name.test.mts 2>&1 | keep
    } > $out/$base-output$r.txt
  done
  { echo "\$ node examples/5.2/no-socket.mts"
    timeout 30 node $out/no-socket.mts 2>&1
  } > $out/no-socket-output$r.txt
done
for base in no-server with-server stub-lies no-socket; do
  diff $out/$base-output.txt $out/$base-output-run1.txt && echo "$base: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.2/' || true   # prints nothing when none is left
