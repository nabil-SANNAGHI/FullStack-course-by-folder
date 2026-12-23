#!/usr/bin/env bash
# file: examples/4.10/quiz/probe-quiz.sh
# Runs the 4.10.15 quiz program twice, diffs the runs and checks that no child is left.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10/quiz
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo "\$ env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \\"
    echo "    examples/4.10/quiz/quiz.mts"
    env -u NODE_OPTIONS timeout 60 node --disable-warning=ExperimentalWarning \
      examples/4.10/quiz/quiz.mts 2>&1; } > $out/quiz-output$r.txt
done
diff $out/quiz-output.txt $out/quiz-output-run1.txt && echo "quiz: two runs identical"
echo "children left: $(pgrep -fc '^[^ ]*node .*quiz.mts child' || true)"
ls $out | grep -c heapsnapshot || true
