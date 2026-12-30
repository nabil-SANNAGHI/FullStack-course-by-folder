#!/usr/bin/env bash
# file: examples/5.6/quiz/probe-quiz.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/5.6/quiz; run it to re-save them, then read `git diff`.
# Runs the 5.6.15 quiz program twice, diffs the runs and checks that no process is
# left. Each app listens on port 0 and is closed by the program; examples/dist is removed.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.6/quiz
for r in "" "-run1"; do
  cli="node scripts/run-nest-example.mjs examples/5.6/quiz/quiz.mts"
  { echo "\$ $cli"; timeout 120 $cli 2>&1; } > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt && echo "quiz: two runs identical"
rm -rf examples/dist
pgrep -f '^[^ ]*node .*examples/5.6/' || true   # prints nothing when none is left
