#!/usr/bin/env bash
# file: examples/4.10/probe-lab-a.sh
# Lab A (Section 4.10.11): the 17 new tests twice (durations removed), ten more runs idle
# and ten under CPU load (8 busy loops on the 4 CPUs; pass counts only), the checkpoint
# commands once (npm test, typecheck, node --test server/test/), the demo twice (ports
# 3685 and 3686; the numbers that vary go to the samples files). Every child is killed
# by pid and the script ends by counting what is left. Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/4.10
tests="server/test/diag-config.test.mts server/test/memory-sampler.test.mts"
tests="$tests server/test/snapshot-trigger.test.mts server/test/diag-server.test.mts"
tests="$tests server/test/serve-diag.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for p in 3672 3685 3686; do
  [ "$(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:$p/)" = 000 ] ||
    { echo "port $p is in use"; exit 1; }
done
for r in "" "-run1"; do
  {
    echo "\$ cd acme-orders && node --test server/test/diag-config.test.mts \\"
    echo "    server/test/memory-sampler.test.mts server/test/snapshot-trigger.test.mts \\"
    echo "    server/test/diag-server.test.mts server/test/serve-diag.test.mts"
    (cd acme-orders && timeout 120 node --test $tests 2>&1 | keep)
  } > $out/lab-a-tests-output$r.txt
  {
    echo '$ env -u NODE_OPTIONS node examples/4.10/lab-a-demo.mts'
    timeout 60 env -u NODE_OPTIONS node $out/lab-a-demo.mts 2>&1
  } > $out/lab-a-demo-output$r.txt
  {
    echo '$ env -u NODE_OPTIONS node examples/4.10/lab-a-demo.mts --samples'
    timeout 60 env -u NODE_OPTIONS node $out/lab-a-demo.mts --samples 2>&1 | tail -1
  } > $out/lab-a-demo-samples$r.txt
done
for r in "" "-run1"; do
  {
    echo '$ node examples/4.10/lab-a-heap-keys.mts'
    node $out/lab-a-heap-keys.mts 2>&1
  } > $out/lab-a-heap-keys-output$r.txt
done
diff $out/lab-a-heap-keys-output.txt $out/lab-a-heap-keys-output-run1.txt && echo "heap keys identical"
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --test \\"
  echo "    server/test/diag-*.test.mts server/test/memory-sampler.test.mts \\"
  echo "    server/test/snapshot-trigger.test.mts server/test/serve-diag.test.mts; \\"
  echo "    done | grep -E '^ℹ (pass|fail) '"
  for i in $(seq 1 10); do (cd acme-orders && timeout 120 node --test $tests 2>&1); done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-a-repeat-output.txt
# Under load: eight busy loops on four CPUs, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do node -e 'for (;;) {}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share the four CPUs"
  for i in $(seq 1 10); do (cd acme-orders && timeout 120 node --test $tests 2>&1); done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-a-load-output.txt
kill "${busy[@]}"; wait "${busy[@]}" 2>/dev/null
{
  echo '$ cd acme-orders && npm test'
  (cd acme-orders && timeout 580 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && npm run typecheck; echo $?'
  (cd acme-orders && npm run typecheck > /dev/null 2>&1; echo $?)
  echo '$ cd acme-orders && node --test server/test/'
  (cd acme-orders && timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
} > $out/lab-a-checkpoint-output.txt
cat $out/lab-a-checkpoint-output.txt
echo "left: $(pgrep -fc '^[^ ]*node .*(serve-diag\.mts|for \(;;\))')"
echo "snapshot files in the repository: $(find . -name '*.heapsnapshot' -not -path '*/node_modules/*' | wc -l)"
