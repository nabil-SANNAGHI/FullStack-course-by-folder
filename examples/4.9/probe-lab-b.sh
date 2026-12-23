#!/usr/bin/env bash
# file: examples/4.9/probe-lab-b.sh
# Lab B (Section 4.9.12): the 14 new tests twice (durations removed), the demo twice
# (port 3681; the load numbers go to the samples files), ten more runs of the tests idle
# and ten under CPU load (pass counts only), then the checkpoint commands once. Every
# child is killed by pid and the script ends by counting what is left. Run from the
# repository root.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=../examples/4.9
tests="server/test/restart-policy.test.mts server/test/cluster-main.test.mts"
tests="$tests server/test/serve-cluster.test.mts server/test/load.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for r in "" "-run1"; do
  {
    echo "\$ node --test server/test/restart-policy.test.mts \\"
    echo "    server/test/cluster-main.test.mts \\"
    echo "    server/test/serve-cluster.test.mts server/test/load.test.mts"
    timeout 200 node --test $tests 2>&1 | keep
  } > $out/lab-b-tests-output$r.txt
  SAMPLES=examples/4.9/lab-b-load-samples$r.txt timeout 300 bash ../examples/4.9/lab-b-demo.sh \
    > $out/lab-b-demo-output$r.txt 2>&1
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
{
  echo "\$ for i in \$(seq 1 10); do node --test \\"
  echo "    restart-policy cluster-main serve-cluster load; done \\"
  echo "    | grep -E '^ℹ (pass|fail) '"
  for i in $(seq 1 10); do timeout 200 node --test $tests 2>&1; done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-b-repeat-output.txt
# Under load: four busy loops (one per CPU), started here, stopped by pid.
busy=()
for i in 1 2 3 4; do node -e 'for (;;) {}' & busy+=($!); done
{
  echo "\$ # the same ten runs while four processes keep the four CPUs busy"
  for i in $(seq 1 10); do timeout 200 node --test $tests 2>&1; done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-b-load-output.txt
kill "${busy[@]}"; wait "${busy[@]}" 2>/dev/null
{
  echo '$ npm test'
  timeout 550 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
  echo '$ npm run typecheck; echo $?'
  npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
} > $out/lab-b-checkpoint-output.txt
cat $out/lab-b-checkpoint-output.txt
echo "left: $(pgrep -fc '^[^ ]*node .*(serve-cluster\.mts|cluster-crasher\.mts|for \(;;\))')"
