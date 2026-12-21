#!/usr/bin/env bash
# file: examples/4.7/probe-lab-a.sh
# Lab A: the demo twice, the tests twice (durations removed), ten more test runs (pass
# counts only), then the checkpoint commands once (with Lab B's test file set aside).
# Run from the repository root; it changes into acme-orders/ for the commands that
# need it.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=../examples/4.7
tests="server/test/body.test.mts server/test/http-server.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for r in "" "-run1"; do
  bash $out/lab-a-demo.sh > $out/lab-a-run-output$r.txt 2>&1
  {
    echo "\$ node --test $tests"
    timeout 120 node --test $tests 2>&1 | keep
  } > $out/lab-a-tests-output$r.txt
done
diff $out/lab-a-run-output.txt $out/lab-a-run-output-run1.txt && echo "demo identical"
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt \
  && echo "tests identical"
{
  echo "\$ for i in \$(seq 1 10); do node --test \\"
  echo "    server/test/body.test.mts server/test/http-server.test.mts; done \\"
  echo "    | grep -E '^ℹ pass '"
  for i in $(seq 1 10); do timeout 120 node --test $tests 2>&1; done \
    | grep -E '^ℹ pass '
} > $out/lab-a-repeat-output.txt
# Lab B (Section 4.7.12) comes after this lab: set its test file aside, so the counts
# below are those of the tree at the end of Lab A. The trap puts the file back.
aside=$(mktemp -d)
mv server/test/api-client.test.mts $aside/
trap 'mv $aside/api-client.test.mts server/test/; rmdir $aside' EXIT
{
  echo '$ npm test'
  timeout 500 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
  echo '$ npm run typecheck; echo $?'
  npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
} > $out/lab-a-checkpoint-output.txt
cat $out/lab-a-checkpoint-output.txt
