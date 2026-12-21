#!/usr/bin/env bash
# file: examples/4.6/probe-lab-b.sh
# Lab B (4.6.12): the new test file twice, ten further runs, the typing check, the demo
# twice, the whole suite once. Run from the repo root.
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
    echo '$ node ../examples/4.6/lab-b-demo.mts'
    timeout 120 node ../examples/4.6/lab-b-demo.mts 2>&1
  } > ../$out/lab-b-demo-output$r.txt 2>&1
done
{
  echo '$ for i in 1 2 3 4 5 6 7 8 9 10; do node --test server/test/server-events.test.mts; done'
  for i in 1 2 3 4 5 6 7 8 9 10; do
    timeout 120 node --test server/test/server-events.test.mts 2>&1 |
      grep -E "^ℹ (pass|fail)" | tr '\n' ' '
    echo
  done
} > ../$out/lab-b-repeat-output.txt 2>&1
# The typing check: wrong lines in a scratch file, removed afterwards.
scratch=server/test/typing-scratch.mts
cp ../$out/lab-b-typing-scratch.txt $scratch
{
  echo '$ npx tsc -p server'
  timeout 300 npx tsc -p server 2>&1 | grep -E "^server/test/typing-scratch" |
    sed -E 's/^server\/test\/typing-scratch.mts//' |
    cut -c1-82 | sed -E 's/^(.{82})$/\1.../'
} > ../$out/lab-b-typing-output.txt 2>&1
rm -f $scratch
{
  echo '$ npm test'
  timeout 300 npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"
  echo '$ npm run typecheck; echo $?'
  timeout 300 npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E "^ℹ (tests|pass|fail)"
} > ../$out/lab-b-suite-output.txt 2>&1
