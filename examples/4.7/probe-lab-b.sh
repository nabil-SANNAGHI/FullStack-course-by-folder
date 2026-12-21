#!/usr/bin/env bash
# file: examples/4.7/probe-lab-b.sh
# Lab B: the api-client tests twice (durations removed), the demo twice, ten more test
# runs (pass counts only), then the checkpoint commands once. Run from the repository
# root; it changes into acme-orders/ for the commands that need it.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=../examples/4.7
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for r in "" "-run1"; do
  {
    echo '$ node --test server/test/api-client.test.mts'
    timeout 120 node --test server/test/api-client.test.mts 2>&1 | keep
  } > $out/lab-b-tests-output$r.txt
  {
    echo '$ node examples/4.7/lab-b-demo.mts'
    (cd .. && timeout 60 node examples/4.7/lab-b-demo.mts 2>&1)
  } > $out/lab-b-demo-output$r.txt
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt \
  && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
{
  echo "\$ for i in \$(seq 1 10); do node --test server/test/api-client.test.mts; done \\"
  echo "    | grep -E '^ℹ pass '"
  for i in $(seq 1 10); do
    timeout 120 node --test server/test/api-client.test.mts 2>&1
  done | grep -E '^ℹ pass '
} > $out/lab-b-repeat-output.txt
{
  echo '$ npm test'
  timeout 500 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
  echo '$ npm run typecheck; echo $?'
  npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
} > $out/lab-b-checkpoint-output.txt
cat $out/lab-b-checkpoint-output.txt
