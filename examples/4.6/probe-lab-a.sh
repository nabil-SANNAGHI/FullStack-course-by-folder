#!/usr/bin/env bash
# file: examples/4.6/probe-lab-a.sh
# Lab A (4.6.11): the new test file twice, ten further runs, the whole suite once.
# Run from the repo root. The suite counts are those with Lab A's files only.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
cd acme-orders || exit 1
for r in "" "-run1"; do
  {
    echo '$ node --test server/test/request-context.test.mts'
    timeout 120 node --test server/test/request-context.test.mts 2>&1 |
      grep -E "^(✔|✖|ℹ (tests|pass|fail))" | sed "s/ ([0-9.]*ms)//"
  } > ../$out/lab-a-tests-output$r.txt 2>&1
done
{
  echo '$ for i in 1 2 3 4 5 6 7 8 9 10; do node --test '\
'server/test/request-context.test.mts; done'
  for i in 1 2 3 4 5 6 7 8 9 10; do
    timeout 120 node --test server/test/request-context.test.mts 2>&1 |
      grep -E "^ℹ (pass|fail)" | tr '\n' ' '
    echo
  done
} > ../$out/lab-a-repeat-output.txt 2>&1
{
  echo '$ npm test'
  timeout 300 npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"
  echo '$ npm run typecheck; echo $?'
  timeout 300 npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E "^ℹ (tests|pass|fail)"
} > ../$out/lab-a-suite-output.txt 2>&1
