#!/usr/bin/env bash
# file: examples/5.10/probe-drain-room.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs drain-room (Section 5.10.4) twice and diffs the runs. Run from the repository
# root. One process per run, three startApp calls in it, port 0 (never printed).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node examples/5.10/drain-room.mts"
    timeout 120 node examples/5.10/drain-room.mts 2>&1
  } > $out/drain-room-output$r.txt
done
diff $out/drain-room-output.txt $out/drain-room-output-run1.txt \
  && echo "drain-room: two runs identical" || echo "drain-room: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.10/' || true
