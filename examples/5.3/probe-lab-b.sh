#!/usr/bin/env bash
# file: examples/5.3/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of Lab B (and their -run1 twins)
# in examples/5.3; run it to re-save them, then read `git diff`.
# Lab B (Section 5.3.12): the lab's tests twice (durations removed), ten more runs idle
# and ten under CPU load (eight busy loops; counts only), the checkpoint commands once
# (npm test, typecheck, the other suites), the file listing and `git status --short` of
# acme-orders (the state before the commit), the demo twice (ports 3716 to 3718) and the
# differences script twice. Every busy loop is a `timeout 600 node -e` child killed by
# its pid; the script ends by listing what is left. It reads the LIVE tree.
# The mutant runs are other scripts (probe-lab-b-mutants.sh, probe-lab-b-survivors.sh).
# Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.3
keep() { grep -E '^(✔|✖)|^ℹ (tests|pass|fail) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
for r in "" "-run1"; do
  { echo '$ cd acme-orders && npm run test:nest'
    (cd acme-orders && timeout 120 npm run test:nest 2>&1 | keep)
  } > $out/lab-b-tests-output$r.txt
  timeout 90 bash $out/lab-b-demo.sh > $out/lab-b-demo-output$r.txt 2>&1
  { echo '$ node examples/5.3/lab-b-differences.mts'
    timeout 60 node $out/lab-b-differences.mts 2>&1
  } > $out/lab-b-differences-output$r.txt
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
diff $out/lab-b-differences-output.txt $out/lab-b-differences-output-run1.txt \
  && echo "differences identical"
dist="api-nest/dist/api-nest/test"
tests=$(cd acme-orders && ls $dist/*.test.mjs | tr '\n' ' ')
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --enable-source-maps \\"
  echo "    --test $dist/*.test.mjs; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $tests \
      2>&1) | counts)"
  done
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $tests \
      2>&1) | counts)"
  done
} > $out/lab-b-load-output.txt
for pid in "${busy[@]}"; do kill "$pid"; done
sleep 1
{
  echo '$ cd acme-orders && npm test | grep -E "^ℹ (tests|pass|fail) "'
  (cd acme-orders && timeout 580 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && npm run typecheck; echo $?'
  (cd acme-orders && npm run typecheck > /dev/null 2>&1; echo $?)
  echo '$ cd acme-orders && node --test server/test/ | grep -E "^ℹ (tests|pass|fail) "'
  (cd acme-orders && timeout 300 node --test server/test/ 2>&1 \
    | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && node --test api-express/test/ | grep -E "^ℹ (tests|pass|fail) "'
  (cd acme-orders && timeout 300 node --test api-express/test/ 2>&1 \
    | grep -E '^ℹ (tests|pass|fail) ')
} > $out/lab-b-checkpoint-output.txt
{
  echo '$ cd acme-orders && find api-nest -path api-nest/dist -prune -o -type f -print | sort'
  (cd acme-orders && find api-nest -path api-nest/dist -prune -o -type f -print | sort)
  echo '$ cd acme-orders && npm pkg get scripts.dev:nest | fold -s -w 84 | sed "s/ *\$//"'
  (cd acme-orders && npm pkg get scripts.dev:nest | fold -s -w 84 | sed 's/ *$//')
} > $out/lab-b-files-output.txt
cat $out/lab-b-repeat-output.txt $out/lab-b-load-output.txt $out/lab-b-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*examples/5.3/')"
echo "serve-nest left: $(pgrep -fc 'serve-nest')"
for port in 3716 3717 3718; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
