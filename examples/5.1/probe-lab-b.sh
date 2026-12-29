#!/usr/bin/env bash
# file: examples/5.1/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of its examples (and their
# -run1 twins) in examples/5.1; run it to re-save them, then read `git diff`.
# Lab B (Section 5.1.12): the new tests twice (durations removed), ten more runs idle and
# ten under CPU load (eight busy loops; counts only), the checkpoint commands once
# (npm test, typecheck, node --test server/test/), the git diff of start-app.mts and the
# demo twice (ports 3702 and 3703). Every busy loop is a `timeout 600 node -e` child
# killed by its pid; the script ends by listing what is left. The mutant run is a
# separate script (probe-lab-b-mutants.sh). Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.1
new="api-express/test/request-context.test.mts api-express/test/access-log.test.mts"
new="$new api-express/test/express-server.test.mts api-express/test/serve-express.test.mts"
new="$new server/test/start-app-create-server.test.mts"
contract="api-express/test/contract.test.mts server/test/contract.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
for r in "" "-run1"; do
  {
    echo "\$ cd acme-orders && node --test api-express/test/request-context.test.mts \\"
    echo "    api-express/test/access-log.test.mts api-express/test/express-server.test.mts \\"
    echo "    api-express/test/serve-express.test.mts \\"
    echo "    server/test/start-app-create-server.test.mts"
    (cd acme-orders && timeout 120 node --test $new 2>&1 | keep)
    echo "\$ cd acme-orders && node --test api-express/test/contract.test.mts \\"
    echo "    server/test/contract.test.mts   # the four new cases, one line each"
    (cd acme-orders && timeout 120 node --test $contract 2>&1 | keep \
      | grep -E 'unknown path|trailing slash|x-request-id|^ℹ (tests|pass|fail) ')
  } > $out/lab-b-tests-output$r.txt
  timeout 90 bash $out/lab-b-demo.sh > $out/lab-b-demo-output$r.txt 2>&1
done
# The only change under server/src/ in Part 05, against Lab A's commit.
{
  echo '$ git diff --stat 5fd6602 -- acme-orders/server/src'
  git diff --stat 5fd6602 -- acme-orders/server/src
  echo '$ git diff -U1 5fd6602 -- acme-orders/server/src/app/start-app.mts'
  git diff -U1 5fd6602 -- acme-orders/server/src/app/start-app.mts | tail -n +5
} > $out/lab-b-diff-output.txt
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --test \\"
  echo "    <the five new files and both contract files>; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --test $new $contract 2>&1) | counts)"
  done
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --test $new $contract 2>&1) | counts)"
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
} > $out/lab-b-checkpoint-output.txt
cat $out/lab-b-repeat-output.txt $out/lab-b-load-output.txt $out/lab-b-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*(serve-express|test/[a-z-]+\.test)\.mts')"
echo "port 3702 answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:3702/health)"
echo "port 3703 answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:3703/health)"
