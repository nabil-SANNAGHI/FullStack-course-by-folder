#!/usr/bin/env bash
# file: examples/5.9/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of Lab B (and their -run1 twins)
# in examples/5.9; run it to re-save them, then read `git diff`.
# Lab B (Section 5.9.12), adapted from probe-lab-a.sh: the Nest suite twice (durations
# removed) and the hybrid file on its own, ten more runs idle and ten under CPU load (eight
# busy loops on 4 CPUs; counts only), and the checkpoint commands once (npm test, typecheck,
# the other suites, the diff stat). There is no demo in Lab B: the tests close both doors
# in one process, and the two-process run is Lab A's demo. Every busy loop is a
# `timeout 600 node -e` child killed by its pid; the script ends by listing what is left.
# It reads the LIVE tree and edits nothing. New files need `git add -N` before the lab is
# committed, so that the diff stat shows them. The mutant runs are other scripts
# (probe-lab-b-mutants.sh, probe-lab-b-survivors.sh, probe-lab-b-hang.sh). Run from the
# repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.9
BASE=49d0b5f
D=api-nest/dist/api-nest/test
keep() { grep -E '^(✔|✖|﹣)|^ℹ (tests|pass|fail|skipped) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail|skipped) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
for r in "" "-run1"; do
  { echo '$ cd acme-orders && npm run test:nest | grep -E "^ℹ (tests|pass|fail|skipped) "'
    (cd acme-orders && timeout 120 npm run test:nest 2>&1 \
      | grep -E '^ℹ (tests|pass|fail|skipped) ')
    echo '$ cd acme-orders && node --test api-nest/dist/api-nest/test/hybrid.test.mjs'
    (cd acme-orders && timeout 120 node --enable-source-maps --test $D/hybrid.test.mjs 2>&1) \
      | keep | grep -E '^(✔|✖|﹣)|^ℹ tests '
  } > $out/lab-b-tests-output$r.txt
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
{
  echo '$ cd acme-orders && for i in $(seq 1 10); do echo "run $i: $(node \'
  echo "    --enable-source-maps --test $D/*.test.mjs 2>&1 \\"
  echo "    | grep -E '^ℹ (pass|fail|skipped) ' | tr '\\n' ' ' | sed -E 's/ℹ //g; s/ \$//')\"; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $D/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ for i in 1 2 3 4 5 6 7 8; do node -e 'for(;;){}' & done   # 8 busy loops, $(nproc) CPUs"
  echo '$ cd acme-orders && for i in $(seq 1 10); do echo "run $i: $(node \'
  echo "    --enable-source-maps --test $D/*.test.mjs 2>&1 \\"
  echo "    | grep -E '^ℹ (pass|fail|skipped) ' | tr '\\n' ' ' | sed -E 's/ℹ //g; s/ \$//')\"; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $D/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-b-load-output.txt
for pid in "${busy[@]}"; do kill "$pid"; done
sleep 1
{
  echo '$ cd acme-orders && npm test | grep -E "^ℹ (tests|pass|fail|skipped) "'
  (cd acme-orders && timeout 580 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail|skipped) ')
  echo '$ cd acme-orders && npm run typecheck; echo $?'
  (cd acme-orders && npm run typecheck > /dev/null 2>&1; echo $?)
  echo '$ cd acme-orders && node --test server/test/ | grep -E "^ℹ (tests|pass|fail) "'
  (cd acme-orders && timeout 300 node --test server/test/ 2>&1 \
    | grep -E '^ℹ (tests|pass|fail) ')
  echo '$ cd acme-orders && node --test api-express/test/ | grep -E "^ℹ (tests|pass|fail) "'
  (cd acme-orders && timeout 300 node --test api-express/test/ 2>&1 \
    | grep -E '^ℹ (tests|pass|fail) ')
  echo "\$ git diff --stat $BASE -- acme-orders"
  git diff --stat $BASE -- acme-orders
} > $out/lab-b-checkpoint-output.txt
cat $out/lab-b-repeat-output.txt $out/lab-b-load-output.txt $out/lab-b-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc '^[^ ]*node -e for\(;;\)')"
