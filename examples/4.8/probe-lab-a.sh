#!/usr/bin/env bash
# file: examples/4.8/probe-lab-a.sh
# Lab A (Section 4.8.11): the 18 new tests twice (durations removed), ten more runs
# (pass counts only), then the checkpoint commands once. Run from the repository root;
# it changes into acme-orders/ for the commands that need it.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=../examples/4.8
tests="server/test/config.test.mts server/test/logger.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for r in "" "-run1"; do
  {
    echo "\$ node --test $tests"
    timeout 120 node --test $tests 2>&1 | keep
  } > $out/lab-a-tests-output$r.txt
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt \
  && echo "tests identical"
{
  echo "\$ for i in \$(seq 1 10); do node --test \\"
  echo "    server/test/config.test.mts server/test/logger.test.mts; done \\"
  echo "    | grep -E '^ℹ (pass|fail) '"
  for i in $(seq 1 10); do timeout 120 node --test $tests 2>&1; done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-a-repeat-output.txt
# Lab B's four test files are set aside for the checkpoint, so the counts are the ones
# at the end of Lab A (403 + 18 and 97 + 18); they are put back on exit.
aside=$(mktemp -d)
labb="error-handler process-handlers http-server-errors serve"
restore() {
  for name in $labb; do
    [ -f $aside/$name.test.mts ] && mv $aside/$name.test.mts server/test/
  done
  rmdir $aside 2>/dev/null
}
trap restore EXIT
for name in $labb; do mv server/test/$name.test.mts $aside/; done
{
  echo '$ npm test'
  timeout 500 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
  echo '$ npm run typecheck; echo $?'
  npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
} > $out/lab-a-checkpoint-output.txt
restore
cat $out/lab-a-checkpoint-output.txt
