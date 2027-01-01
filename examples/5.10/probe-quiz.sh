#!/usr/bin/env bash
# file: examples/5.10/probe-quiz.sh
# WARNING: overwrites quiz-output.txt and quiz-output-run1.txt in examples/5.10. Runs
# the 5.10.15 quiz twice (no server, no clock; it prints no port) and diffs the runs.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node examples/5.10/quiz.mts"
    timeout 120 node examples/5.10/quiz.mts 2>&1
  } > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt \
  && echo "quiz: two runs identical" || echo "quiz: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.10/' || echo "no leftover process"
