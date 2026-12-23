#!/usr/bin/env bash
# file: examples/4.9/quiz/probe-quiz.sh
# Runs the 4.9.15 quiz program twice, diffs the runs and checks that no child is left.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9/quiz
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo "\$ node examples/4.9/quiz/quiz.mts"
    timeout 60 node examples/4.9/quiz/quiz.mts 2>&1; } > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt && echo "quiz: two runs identical"
echo "children left: $(pgrep -fc '^[^ ]*node .*examples/4.9/quiz/quiz-')"
