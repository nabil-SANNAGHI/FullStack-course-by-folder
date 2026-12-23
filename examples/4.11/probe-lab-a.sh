#!/usr/bin/env bash
# file: examples/4.11/probe-lab-a.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Lab A (Section 4.11.11): the new tests twice (durations removed), ten more runs idle and
# ten under CPU load (eight busy loops on the four CPUs; counts only), the checkpoint
# commands once (npm test, typecheck, node --test server/test/), the demo twice (port
# 3689). Every busy loop is a `timeout 600 node -e` child killed by its pid; the script
# ends by listing what is left. The mutant run is a separate script
# (probe-lab-a-mutants.sh). Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/4.11
tests="server/test/shutdown-config.test.mts server/test/drain.test.mts"
tests="$tests server/test/probes.test.mts server/test/shutdown.test.mts"
tests="$tests server/test/shutdown-signal.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
for r in "" "-run1"; do
  {
    echo "\$ cd acme-orders && node --test server/test/shutdown-config.test.mts \\"
    echo "    server/test/drain.test.mts server/test/probes.test.mts \\"
    echo "    server/test/shutdown.test.mts server/test/shutdown-signal.test.mts"
    (cd acme-orders && timeout 120 node --test $tests 2>&1 | keep)
  } > $out/lab-a-tests-output$r.txt
  timeout 60 bash $out/lab-a-demo.sh > $out/lab-a-demo-raw$r.txt 2>&1
  { echo '$ bash examples/4.11/lab-a-demo.sh'; cat $out/lab-a-demo-raw$r.txt; } \
    > $out/lab-a-demo-output$r.txt
  rm -f $out/lab-a-demo-raw$r.txt
done
for r in "" "-run1"; do
  { echo '$ node examples/4.11/zod-refine-order.mts'
    node $out/zod-refine-order.mts 2>&1; } > $out/zod-refine-order-output$r.txt
done
diff $out/zod-refine-order-output.txt $out/zod-refine-order-output-run1.txt \
  && echo "zod refine order identical"
for r in "" "-run1"; do
  { echo '$ node examples/4.11/lab-a-stuck-step.mts; echo "process exit code $?"'
    timeout 20 node $out/lab-a-stuck-step.mts 2>&1
    echo "process exit code $?"; } > $out/lab-a-stuck-step-output$r.txt
done
diff $out/lab-a-stuck-step-output.txt $out/lab-a-stuck-step-output-run1.txt \
  && echo "stuck step identical"
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --test \\"
  echo "    server/test/shutdown-config.test.mts server/test/drain.test.mts \\"
  echo "    server/test/probes.test.mts server/test/shutdown.test.mts \\"
  echo "    server/test/shutdown-signal.test.mts; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --test $tests 2>&1) | counts)"
  done
} > $out/lab-a-repeat-output.txt
# Under load: eight busy loops on four CPUs, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share the four CPUs"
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
echo "app left: $(pgrep -fc '^[^ ]*node .*graceful-fixture\.mts')"
echo "port 3689 answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:3689/)"
