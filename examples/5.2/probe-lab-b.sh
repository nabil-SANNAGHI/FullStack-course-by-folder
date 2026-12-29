#!/usr/bin/env bash
# file: examples/5.2/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.2; run it to re-save them, then read `git diff`.
# Lab B (Section 5.2.12): the lab's tests twice (durations removed), ten more runs idle
# and ten under CPU load (eight busy loops; counts only), the checkpoint commands once
# (npm test, typecheck, node --test server/test/, node --test api-express/test/), the
# the Lab A differences script run again on the Lab B tree twice (compared with the
# saved Lab A table), the file listing and `git status --short` of acme-orders (the state
# before the commit), and the demo twice (ports 3707 to 3709). Every busy loop is a
# `timeout 600 node -e` child killed by its pid; the script ends by listing what is left. The mutant run is a separate script (probe-lab-b-mutants.sh).
# Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.2
tests="api-express/test/repository.test.mts api-express/test/service.test.mts"
tests="$tests api-express/test/create-app.test.mts api-express/test/orders-router.test.mts"
tests="$tests api-express/test/contract.test.mts server/test/contract.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
for r in "" "-run1"; do
  {
    echo "\$ cd acme-orders && node --test --test-concurrency=1 \\"
    echo "    api-express/test/{repository,service,create-app,orders-router,\\"
    echo "    contract}.test.mts server/test/contract.test.mts"
    (cd acme-orders && timeout 120 node --test --test-concurrency=1 $tests 2>&1 | keep)
  } > $out/lab-b-tests-output$r.txt
  timeout 60 bash $out/lab-b-demo.sh > $out/lab-b-demo-output$r.txt 2>&1
  { echo '$ node examples/5.2/lab-a-differences.mts'
    timeout 60 node $out/lab-a-differences.mts 2>&1; } > $out/lab-b-differences-output$r.txt
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
diff $out/lab-b-differences-output.txt $out/lab-b-differences-output-run1.txt \
  && echo "differences identical"
diff $out/lab-a-differences-output.txt $out/lab-b-differences-output.txt \
  && echo "differences equal to the Lab A table"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --test \\"
  echo "    api-express/test/{repository,service,create-app,orders-router,\\"
  echo "    contract}.test.mts server/test/contract.test.mts; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --test $tests 2>&1) | counts)"
  done
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --test $tests 2>&1) | counts)"
  done
} > $out/lab-b-load-output.txt
for pid in "${busy[@]}"; do kill "$pid"; done
sleep 1
{
  echo '$ cd acme-orders && npm test'
  (cd acme-orders && timeout 580 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && npm run typecheck; echo $?'
  (cd acme-orders && npm run typecheck > /dev/null 2>&1; echo $?)
  echo '$ cd acme-orders && node --test server/test/'
  (cd acme-orders && timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && node --test api-express/test/'
  (cd acme-orders && timeout 300 node --test api-express/test/ 2>&1 \
    | grep -E '^ℹ (tests|pass|fail) ')
} > $out/lab-b-checkpoint-output.txt
{
  echo '$ cd acme-orders && find api-express/src api-express/test -name "*.mts" | sort'
  (cd acme-orders && find api-express/src api-express/test -name '*.mts' | LC_ALL=C sort)
  echo '$ git status --short -- acme-orders'
  git status --short -- acme-orders
} > $out/lab-b-files-output.txt
cat $out/lab-b-repeat-output.txt $out/lab-b-load-output.txt $out/lab-b-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*(lab-b-server|serve-express|test/[a-z-]+\.test)\.mts')"
for port in 3707 3708 3709; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
