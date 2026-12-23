#!/usr/bin/env bash
# file: examples/4.11/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Lab B (Section 4.11.12): the new tests twice (durations removed), ten more runs idle and
# ten under CPU load (eight busy loops on the four CPUs; counts only), the checkpoint
# commands once (npm test, typecheck, node --test server/test/), and the demo twice
# (ports 3689 to 3692; the Docker part starts a private daemon if none answers). Every
# busy loop is a `timeout 600 node -e` child killed by its pid; the script ends by
# listing what is left. The mutant run is a separate script (probe-lab-b-mutants.sh).
# Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/4.11
tests="server/test/start-app.test.mts server/test/cluster-stop.test.mts"
tests="$tests server/test/serve-prod.test.mts server/test/container-files.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
for r in "" "-run1"; do
  {
    echo "\$ cd acme-orders && node --test server/test/start-app.test.mts \\"
    echo "    server/test/cluster-stop.test.mts server/test/serve-prod.test.mts \\"
    echo "    server/test/container-files.test.mts"
    (cd acme-orders && timeout 180 node --test $tests 2>&1 | keep)
  } > $out/lab-b-tests-output$r.txt
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
for r in "" "-run1"; do
  timeout 400 bash $out/lab-b-demo.sh > $out/lab-b-demo-output$r.txt \
    2> $out/lab-b-demo-samples$r.txt
done
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --test \\"
  echo "    server/test/start-app.test.mts server/test/cluster-stop.test.mts \\"
  echo "    server/test/serve-prod.test.mts server/test/container-files.test.mts; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 180 node --test $tests 2>&1) | counts)"
  done
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops on four CPUs, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share the four CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 180 node --test $tests 2>&1) | counts)"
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
echo "serve-prod left: $(pgrep -fc '^[^ ]*node .*serve-prod\.mts')"
for p in 3689 3690 3691 3692; do
  echo "port $p answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:$p/)"
done
echo "strict dockerd: $(pgrep -x dockerd | wc -l), containerd: $(pgrep -f containerd | wc -l)"
