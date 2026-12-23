#!/usr/bin/env bash
# file: examples/4.8/probe-config-sources.sh
# Runs the 4.8.2 examples twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
for name in env-parse env-load; do
  for r in "" "-run1"; do
    { echo "\$ node examples/4.8/$name.mts"
      timeout 60 node examples/4.8/$name.mts 2>&1; } > $out/$name-output$r.txt
  done
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
for r in "" "-run1"; do
  { echo '$ bash examples/4.8/env-flags.sh'
    timeout 120 bash examples/4.8/env-flags.sh 2>&1; } > $out/env-flags-output$r.txt
done
diff $out/env-flags-output.txt $out/env-flags-output-run1.txt \
  && echo "env-flags: two runs identical"
