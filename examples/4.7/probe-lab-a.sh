#!/usr/bin/env bash
# file: examples/4.7/probe-lab-a.sh
# Runs the Lab A tests twice (durations removed), ten more times (pass counts only),
# then the checkpoint commands once. Run from acme-orders/.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=../examples/4.7
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for r in "" "-run1"; do
  {
    echo '$ node --test server/test/body.test.mts server/test/http-server.test.mts'
    timeout 120 node --test server/test/body.test.mts server/test/http-server.test.mts 2>&1 | keep
  } > $out/lab-a-tests-output$r.txt
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "two runs identical"
{
  for i in $(seq 1 10); do
    timeout 120 node --test server/test/body.test.mts server/test/http-server.test.mts 2>&1 \
      | grep -E '^ℹ pass ' | tr '\n' ' '
    echo "(run $i)"
  done
} > $out/lab-a-repeat-output.txt
{
  echo '$ npm test'
  timeout 500 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
  echo '$ npm run typecheck; echo $?'
  npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
} > $out/lab-a-checkpoint-output.txt
cat $out/lab-a-checkpoint-output.txt
