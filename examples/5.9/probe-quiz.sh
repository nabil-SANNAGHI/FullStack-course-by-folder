#!/usr/bin/env bash
# file: examples/5.9/probe-quiz.sh
# WARNING: overwrites quiz-output.txt and quiz-output-run1.txt in examples/5.9. Runs
# the 5.9.15 quiz twice (port 0, a gate, no clock; it prints no port) and diffs the
# runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/quiz.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/quiz.mts 2>&1
  } > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt \
  && echo "quiz: two runs identical" || echo "quiz: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.9/' || echo "no leftover process"
