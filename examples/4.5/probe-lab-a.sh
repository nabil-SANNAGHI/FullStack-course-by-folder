#!/usr/bin/env bash
# file: examples/4.5/probe-lab-a.sh
# Lab A (4.5.11): the two new test files twice, the whole suite once, the counts.
# Run from the repo root. The suite counts in lab-a-suite-output.txt (355, 49) are those
# at the end of Lab A; run after Lab B's files exist, the suite shows Lab B's tests too.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
cd acme-orders || exit 1
for r in "" "-run1"; do
  (cd .. && node $out/atomic-mode.mts > $out/atomic-mode-output$r.txt 2>&1)
  {
    echo "node $(node -v)"
    echo '$ node --test server/test/atomic-write.test.mts server/test/ndjson.test.mts'
    timeout 120 node --test server/test/atomic-write.test.mts \
      server/test/ndjson.test.mts 2>&1 |
      grep -E "^(✔|✖|ℹ (tests|pass|fail))" | sed "s/ ([0-9.]*ms)//"
  } > ../$out/lab-a-tests-output$r.txt 2>&1
done
{
  echo '$ npm test'
  timeout 300 npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"
  echo '$ npm run typecheck; echo $?'
  timeout 300 npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E "^ℹ (tests|pass|fail)"
} > ../$out/lab-a-suite-output.txt 2>&1
