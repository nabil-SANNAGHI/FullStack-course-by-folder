#!/usr/bin/env bash
# file: examples/4.1/quiz/probe-quiz.sh
# Runs the Section 4.1.14 quiz file. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "$ node examples/4.1/quiz/order6.mts"
timeout 10 node examples/4.1/quiz/order6.mts
