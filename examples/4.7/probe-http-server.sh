#!/usr/bin/env bash
# file: examples/4.7/probe-http-server.sh
# Runs the 4.7.3 example twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
for r in "" "-run1"; do
  { echo "\$ node examples/4.7/messages.mts"
    timeout 60 node examples/4.7/messages.mts 2>&1; } > $out/messages-output$r.txt
done
diff $out/messages-output.txt $out/messages-output-run1.txt \
  && echo "messages: two runs identical"
