#!/usr/bin/env bash
# file: examples/4.6/probe-lab-b.sh
# Lab B (4.6.12): the new test file twice, ten further runs, the typing check, the demo
# and the three limits twice, the whole suite once. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
cd acme-orders || exit 1
for r in "" "-run1"; do
  {
    echo '$ node --test server/test/server-events.test.mts'
    timeout 120 node --test server/test/server-events.test.mts 2>&1 |
      grep -E "^(✔|✖|ℹ (tests|pass|fail))" | sed "s/ ([0-9.]*ms)//"
  } > ../$out/lab-b-tests-output$r.txt 2>&1
  {
    cmd='for m in order error async; do echo "== $m"; \'$'\n'
    cmd+='  node ../examples/4.6/lab-b-limits.mts $m 2>&1 | \'$'\n'
    cmd+='  grep -E "^(put|stored|still|second|error l|Error)"; '
    cmd+='echo "exit ${PIPESTATUS[0]}"; done'
    echo "\$ $cmd"
    timeout 120 bash -c "$cmd" 2>&1
  } > ../$out/lab-b-limits-output$r.txt 2>&1
  {
    echo '$ node ../examples/4.6/lab-b-demo.mts'
    timeout 120 node ../examples/4.6/lab-b-demo.mts 2>&1
  } > ../$out/lab-b-demo-output$r.txt 2>&1
done
{
  echo '$ for i in 1 2 3 4 5 6 7 8 9 10; do node --test '\
'server/test/server-events.test.mts; done'
  for i in 1 2 3 4 5 6 7 8 9 10; do
    timeout 120 node --test server/test/server-events.test.mts 2>&1 |
      grep -E "^ℹ (pass|fail)" | tr '\n' ' '
    echo
  done
} > ../$out/lab-b-repeat-output.txt 2>&1
# The typing check: wrong lines in a scratch file, removed afterwards. The commands
# are the ones printed in 4.6.12 (run from acme-orders).
{
  echo '$ cp ../examples/4.6/lab-b-typing-scratch.txt server/test/typing-scratch.mts'
  echo '$ npx tsc -p server | sed -n '"'"'s/^server.test.typing-scratch.mts//p'"'"' |' \
    "cut -c1-82"
  cp ../$out/lab-b-typing-scratch.txt server/test/typing-scratch.mts
  timeout 300 npx tsc -p server | sed -n 's/^server.test.typing-scratch.mts//p' |
    cut -c1-82
  echo '$ rm server/test/typing-scratch.mts'
  rm -f server/test/typing-scratch.mts
} > ../$out/lab-b-typing-output.txt 2>&1
{
  echo '$ npm test'
  timeout 300 npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"
  echo '$ npm run typecheck; echo $?'
  timeout 300 npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E "^ℹ (tests|pass|fail)"
} > ../$out/lab-b-suite-output.txt 2>&1
