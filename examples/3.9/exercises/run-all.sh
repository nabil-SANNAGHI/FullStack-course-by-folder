#!/usr/bin/env bash
# file: examples/3.9/exercises/run-all.sh
# Usage (repository root): bash examples/3.9/exercises/run-all.sh
# Section 3.9.13: the output pasted in the book (saved: examples/3.9/exercises-output.txt).
# Needs `npm install` in examples/3.9/image-app (the sizes test and the probe).
set -u
set -o pipefail
cd "$(dirname "$0")/../../.."
T=examples/3.9/exercises
count='grep -E "^ℹ (tests|pass|fail)"'
echo '$ export T=examples/3.9/exercises'
echo "\$ node --import tsx --test \"\$T/*.test.*\" 2>&1 | $count"
node --import tsx --test "$T/*.test.*" 2>&1 | grep -E "^ℹ (tests|pass|fail)"
echo "\$ SOLUTION=1 node --import tsx --test \"\$T/*.test.*\" 2>&1 | $count"
SOLUTION=1 node --import tsx --test "$T/*.test.*" 2>&1 | grep -E "^ℹ (tests|pass|fail)"
echo '$ bash $T/ex-allow/probe-allow.sh'
bash "$T/ex-allow/probe-allow.sh"
echo "exit: $?"
echo '$ bash $T/ex-allow/probe-allow.sh examples/3.9/solutions/ex-allow/next.config.ts'
bash "$T/ex-allow/probe-allow.sh" examples/3.9/solutions/ex-allow/next.config.ts
echo "exit: $?"
