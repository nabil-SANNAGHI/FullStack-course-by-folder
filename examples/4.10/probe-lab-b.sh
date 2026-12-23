#!/usr/bin/env bash
# file: examples/4.10/probe-lab-b.sh
# Lab B (Section 4.10.12): the 17 new tests twice (durations removed), ten more runs idle
# and ten under CPU load (8 busy loops on the 4 CPUs; pass counts only), the checkpoint
# commands once (npm test, typecheck, node --test server/test/), the demo twice (ports
# 3685 and 3686; numbers that vary go to the samples files), the reader-speed example
# twice. Every child is killed by pid and the script ends by counting what is left.
# Run from the repository root.  # (the mutant probe is probe-lab-b-mutants.sh)
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/4.10
tests="server/test/heap-summary.test.mts server/test/cpu-summary.test.mts"
tests="$tests server/test/diag-summary-cli.test.mts server/test/leaky-handlers.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
norm() { sed -E 's#[^ ]*/tmp\.[A-Za-z0-9]+#<tmp>#g'; }
for p in 3685 3686; do
  [ "$(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:$p/)" = 000 ] ||
    { echo "port $p is in use"; exit 1; }
done
for r in "" "-run1"; do
  {
    echo "\$ cd acme-orders && node --test server/test/heap-summary.test.mts \\"
    echo "    server/test/cpu-summary.test.mts server/test/diag-summary-cli.test.mts \\"
    echo "    server/test/leaky-handlers.test.mts"
    (cd acme-orders && timeout 120 node --test $tests 2>&1 | keep)
  } > $out/lab-b-tests-output$r.txt
  bash $out/lab-b-demo.sh > $out/lab-b-demo-raw$r.txt 2>&1
  {
    echo '$ bash examples/4.10/lab-b-demo.sh'
    grep -v '^sample:' $out/lab-b-demo-raw$r.txt | norm
  } > $out/lab-b-demo-output$r.txt
  {
    echo '$ bash examples/4.10/lab-b-demo.sh   # only the lines that vary'
    grep '^sample:' $out/lab-b-demo-raw$r.txt
  } > $out/lab-b-demo-samples$r.txt
  rm $out/lab-b-demo-raw$r.txt
  env -u NODE_OPTIONS timeout 120 node --disable-warning=ExperimentalWarning \
    $out/lab-b-reader-speed.mts > $out/lab-b-reader-raw$r.txt 2>&1
  {
    echo '$ env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \'
    echo '    examples/4.10/lab-b-reader-speed.mts'
    grep -v '^sample:' $out/lab-b-reader-raw$r.txt
  } > $out/lab-b-reader-speed-output$r.txt
  {
    echo '$ env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \'
    echo '    examples/4.10/lab-b-reader-speed.mts   # only the lines that vary'
    grep '^sample:' $out/lab-b-reader-raw$r.txt
  } > $out/lab-b-reader-speed-samples$r.txt
  rm $out/lab-b-reader-raw$r.txt
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
diff $out/lab-b-reader-speed-output.txt $out/lab-b-reader-speed-output-run1.txt &&
  echo "reader speed identical"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --test \\"
  echo "    server/test/heap-summary.test.mts server/test/cpu-summary.test.mts \\"
  echo "    server/test/diag-summary-cli.test.mts server/test/leaky-handlers.test.mts; \\"
  echo "    done | grep -E '^ℹ (pass|fail) '"
  for i in $(seq 1 10); do (cd acme-orders && timeout 120 node --test $tests 2>&1); done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops on four CPUs, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do node -e 'for (;;) {}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share the four CPUs"
  for i in $(seq 1 10); do (cd acme-orders && timeout 120 node --test $tests 2>&1); done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-b-load-output.txt
kill "${busy[@]}"; wait "${busy[@]}" 2>/dev/null
{
  echo '$ cd acme-orders && npm test'
  (cd acme-orders && timeout 580 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && npm run typecheck; echo $?'
  (cd acme-orders && npm run typecheck > /dev/null 2>&1; echo $?)
  echo '$ cd acme-orders && node --test server/test/'
  (cd acme-orders && timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
} > $out/lab-b-checkpoint-output.txt
cat $out/lab-b-checkpoint-output.txt
{
  echo '$ pgrep -fc for the lab processes; find the snapshot files in the repository'
  echo "processes left: $(pgrep -fc '^[^ ]*node .*(leaky-server\.mts|lab-b-|for \(;;\))')"
  echo "snapshot files in the repository: $(find . -name '*.heapsnapshot' \
    -not -path '*/node_modules/*' | wc -l)"
  echo "files in examples/4.10 named tmp or raw: $(ls $out | grep -c -E 'tmp|raw')"
} | tee $out/lab-b-leftovers-output.txt
