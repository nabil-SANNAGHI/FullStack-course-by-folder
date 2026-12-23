#!/usr/bin/env bash
# file: examples/4.9/probe-start.sh
# Runs the 4.9.2 examples twice and diffs the runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo '$ node examples/4.9/child-events.mts'
    timeout 60 node examples/4.9/child-events.mts 2>&1
  } > $out/child-events-output$r.txt
  { echo "node $(node -v)"
    echo '$ node examples/4.9/child-stdio.mts'
    timeout 60 node examples/4.9/child-stdio.mts 2>&1
  } > $out/child-stdio-output$r.txt
  { echo "node $(node -v)"
    echo '$ node examples/4.9/child-noerror.mts'
    timeout 60 node examples/4.9/child-noerror.mts 2>&1 | sed -f examples/4.6/trim.sed
    echo "exit ${PIPESTATUS[0]}"
  } > $out/child-noerror-output$r.txt
done
for f in child-events child-stdio child-noerror; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
sleep 1
echo "leftover: $(pgrep -f "node examples/4.9/child" | wc -l)"
