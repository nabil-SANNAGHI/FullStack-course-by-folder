#!/usr/bin/env bash
# file: examples/4.8/probe-lab-b.sh
# Lab B (Section 4.8.12): the 23 new tests twice (durations removed), the whole server
# folder ten times (pass counts only), then the checkpoint commands once, then the
# demo twice. Run from the repository root; it changes into acme-orders/.
root=$(cd "$(dirname "$0")/../.." && pwd)
cd "$root/acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/4.8
tests="server/test/error-handler.test.mts server/test/process-handlers.test.mts"
tests="$tests server/test/http-server-errors.test.mts server/test/serve.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for r in "" "-run1"; do
  {
    echo '$ node --test server/test/error-handler.test.mts \'
    echo '    server/test/process-handlers.test.mts \'
    echo '    server/test/http-server-errors.test.mts \'
    echo '    server/test/serve.test.mts'
    timeout 120 node --test $tests 2>&1 | keep
  } > $out/lab-b-tests-output$r.txt
  bash $out/lab-b-demo.sh > $out/lab-b-demo-output$r.txt 2>&1
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt \
  && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt \
  | grep -v 'requestId' | head -5
{
  echo "\$ for i in \$(seq 1 10); do node --test server/test/; done \\"
  echo "    | grep -E '^ℹ (pass|fail) '"
  for i in $(seq 1 10); do timeout 300 node --test server/test/ 2>&1; done \
    | grep -E '^ℹ (pass|fail) '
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
