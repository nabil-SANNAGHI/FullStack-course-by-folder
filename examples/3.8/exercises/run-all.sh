#!/usr/bin/env bash
# file: examples/3.8/exercises/run-all.sh
# Usage (repository root): bash examples/3.8/exercises/run-all.sh
# Section 3.8.13: the output pasted in the book (saved: examples/3.8/exercises-output.txt).
set -u
set -o pipefail
cd "$(dirname "$0")/../../.."
T=examples/3.8/exercises
count='grep -E "^ℹ (tests|pass|fail)"'
echo '$ export T=examples/3.8/exercises'
echo "\$ node --import tsx --test \"\$T/*.test.*\" 2>&1 | $count"
node --import tsx --test "$T/*.test.*" 2>&1 | grep -E "^ℹ (tests|pass|fail)"
echo "\$ SOLUTION=1 node --import tsx --test \"\$T/*.test.*\" 2>&1 | $count"
SOLUTION=1 node --import tsx --test "$T/*.test.*" 2>&1 | grep -E "^ℹ (tests|pass|fail)"
echo '$ bash $T/ex-gap/probe-gap.sh'
bash "$T/ex-gap/probe-gap.sh"
echo "exit: $?"
echo '$ bash $T/ex-gap/probe-gap.sh examples/3.8/solutions/ex-gap/proxy.ts'
bash "$T/ex-gap/probe-gap.sh" examples/3.8/solutions/ex-gap/proxy.ts
echo "exit: $?"
echo '$ SECURE=1 bash $T/ex-gap/probe-gap.sh examples/3.8/solutions/ex-gap/proxy.ts'
SECURE=1 bash "$T/ex-gap/probe-gap.sh" examples/3.8/solutions/ex-gap/proxy.ts
echo "exit: $?"
echo '$ SECURE=1 bash $T/ex-gap/probe-gap.sh examples/3.8/solutions/ex-gap/proxy.ts \'
echo '>   examples/3.8/solutions/ex-gap/actions.ts'
SECURE=1 bash "$T/ex-gap/probe-gap.sh" examples/3.8/solutions/ex-gap/proxy.ts \
  examples/3.8/solutions/ex-gap/actions.ts
echo "exit: $?"
