#!/usr/bin/env bash
# file: examples/4.11/quiz/probe-quiz.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs the 4.11.15 quiz program twice, diffs the runs and checks that no child is left.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11/quiz
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo "\$ env -u NODE_OPTIONS node examples/4.11/quiz/quiz.mts"
    env -u NODE_OPTIONS timeout 60 node examples/4.11/quiz/quiz.mts 2>&1; } \
    > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt && echo "quiz: two runs identical"
echo "children left: $(pgrep -fc '^[^ ]*node .*quiz.mts child' || true)"
