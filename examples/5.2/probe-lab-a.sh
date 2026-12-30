#!/usr/bin/env bash
# file: examples/5.2/probe-lab-a.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.2; run it to re-save them, then read `git diff`.
# Lab A (Section 5.2.11): the new tests twice (durations removed), ten more runs idle and
# ten under CPU load (eight busy loops; counts only), the checkpoint commands once
# (npm test, typecheck, node --test server/test/), the differences table twice and the
# demo twice (ports 3704 to 3706). Every busy loop is a `timeout 600 node -e` child killed by its
# pid; the script ends by listing what is left. The mutant run is a separate script
# (probe-lab-a-mutants.sh). Run from the repository root.
# It reads the LIVE tree and overwrites the saved Lab A outputs: since Lab B (Section
# 5.2.12) orders-router.test.mts is another file and the differences script no longer
# prints the Lab A state (the `npm test` count differs at HEAD, 669 against 656; the
# differences table is equal), so run it only from a `git archive` of the Lab A commit,
# 586876d.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.2
tests="api-express/test/contract.test.mts api-express/test/orders-router.test.mts"
tests="$tests api-express/test/error-handler.test.mts api-express/test/validate.test.mts"
tests="$tests api-express/test/schemas.test.mts api-express/test/declared-length.test.mts"
tests="$tests server/test/contract.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
for r in "" "-run1"; do
  {
    echo "\$ cd acme-orders && node --test --test-concurrency=1 \\"
    echo "    api-express/test/{contract,orders-router,\\"
    echo "    error-handler,validate,schemas,declared-length}.test.mts \\"
    echo "    server/test/contract.test.mts"
    (cd acme-orders && timeout 120 node --test --test-concurrency=1 $tests 2>&1 | keep)
  } > $out/lab-a-tests-output$r.txt
  timeout 60 bash $out/lab-a-demo.sh > $out/lab-a-demo-raw$r.txt 2>&1
  { cat $out/lab-a-demo-raw$r.txt; } > $out/lab-a-demo-output$r.txt
  rm -f $out/lab-a-demo-raw$r.txt
  { echo '$ node examples/5.2/lab-a-differences.mts'
    timeout 60 node $out/lab-a-differences.mts 2>&1; } > $out/lab-a-differences-output$r.txt
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
diff $out/lab-a-differences-output.txt $out/lab-a-differences-output-run1.txt \
  && echo "differences identical"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --test \\"
  echo "    api-express/test/{contract,orders-router,error-handler,validate,schemas,\\"
  echo "    declared-length}.test.mts server/test/contract.test.mts; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --test $tests 2>&1) | counts)"
  done
} > $out/lab-a-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --test $tests 2>&1) | counts)"
  done
} > $out/lab-a-load-output.txt
for pid in "${busy[@]}"; do kill "$pid"; done
sleep 1
{
  echo '$ cd acme-orders && npm test'
  (cd acme-orders && timeout 580 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && npm run typecheck; echo $?'
  (cd acme-orders && npm run typecheck > /dev/null 2>&1; echo $?)
  echo '$ cd acme-orders && node --test server/test/'
  (cd acme-orders && timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
} > $out/lab-a-checkpoint-output.txt
cat $out/lab-a-repeat-output.txt $out/lab-a-load-output.txt $out/lab-a-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*(lab-a-server|test/[a-z-]+\.test)\.mts')"
for port in 3704 3705 3706; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
