#!/usr/bin/env bash
# file: examples/5.7/probe-quiz.sh
# WARNING: overwrites quiz-output.txt and quiz-output-run1.txt in examples/5.7. Runs
# the 5.7.15 quiz twice with plain node (`:memory:` only, no port, no file) and
# diffs the runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for r in "" "-run1"; do
  cmd="node examples/5.7/quiz.mts"
  { echo "\$ $cmd"; timeout 120 $cmd 2>&1; } > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt \
  && echo "quiz: two runs identical" || echo "quiz: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
