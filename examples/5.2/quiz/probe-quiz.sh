#!/usr/bin/env bash
# file: examples/5.2/quiz/probe-quiz.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/5.2/quiz; run it to re-save them, then read `git diff`.
# Runs the 5.2.15 quiz program twice, diffs the runs and checks that no process is
# left. The program opens each server on port 0 inside itself and closes it.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.2/quiz
for r in "" "-run1"; do
  { echo "\$ node examples/5.2/quiz/quiz.mts"
    timeout 60 node examples/5.2/quiz/quiz.mts 2>&1; } > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt && echo "quiz: two runs identical"
pgrep -f '^[^ ]*node .*examples/5.2/' || true   # prints nothing when none is left
