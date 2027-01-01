#!/usr/bin/env bash
# file: examples/5.9/probe-lab-a.sh
# WARNING: this script overwrites the saved output files of Lab A (and their -run1 twins)
# in examples/5.9; run it to re-save them, then read `git diff`.
# Lab A (Section 5.9.11), adapted from examples/5.8/probe-lab-a.sh: the Nest suite twice
# (durations removed), ten more runs idle and ten under CPU load (eight busy loops on 4
# CPUs; counts only), the checkpoint commands once (npm test, typecheck, the other suites,
# the diff stat) and the demo twice (ports 3745 and 3746). Every busy loop is a
# `timeout 600 node -e` child killed by its pid; the script ends by listing what is left.
# It reads the LIVE tree (Lab A as committed; after Section 5.9.12 it reads Lab B's tree)
# and edits nothing. New files need `git add -N` before the lab is committed, so that the
# diff stat shows them. The mutant runs are other scripts (probe-lab-a-mutants.sh,
# probe-lab-a-survivors.sh, probe-lab-a-hang.sh). Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.9
BASE=6f09e8d
D=api-nest/dist/api-nest/test
keep() { grep -E '^(✔|✖|﹣)|^ℹ (tests|pass|fail|skipped) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail|skipped) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
{
  echo "\$ git diff --stat $BASE -- acme-orders/package.json acme-orders/package-lock.json"
  git diff --stat $BASE -- acme-orders/package.json acme-orders/package-lock.json
  echo "\$ git diff -U0 $BASE -- acme-orders/package.json | grep '^[+-] '"
  git diff -U0 $BASE -- acme-orders/package.json | grep '^[+-] '
  echo "\$ cd acme-orders && npm ls @nestjs/microservices | sed -E '1s# /.*\$##; /^\$/d'"
  (cd acme-orders && npm ls @nestjs/microservices 2>&1 | sed -E '1s# /.*$##; /^$/d')
} > $out/lab-a-dependency-output.txt
for r in "" "-run1"; do
  { echo '$ cd acme-orders && npm run test:nest | grep -E "^ℹ (tests|pass|fail|skipped) "'
    (cd acme-orders && timeout 120 npm run test:nest 2>&1 \
      | grep -E '^ℹ (tests|pass|fail|skipped) ')
    echo '$ cd acme-orders && for f in quote-handler quote-client quote-service \'
    echo '    quote-api audit; do node --test api-nest/dist/api-nest/test/$f.test.mjs; done'
    for f in quote-handler quote-client quote-service quote-api audit; do
      (cd acme-orders && timeout 120 node --enable-source-maps --test $D/$f.test.mjs 2>&1) \
        | keep | grep -E '^(✔|✖|﹣)|^ℹ tests '
    done
  } > $out/lab-a-tests-output$r.txt
  timeout 90 bash $out/lab-a-demo.sh > $out/lab-a-demo-output$r.txt 2>&1
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
{
  echo '$ cd acme-orders && for i in $(seq 1 10); do echo "run $i: $(node \'
  echo "    --enable-source-maps --test $D/*.test.mjs 2>&1 \\"
  echo "    | grep -E '^ℹ (pass|fail|skipped) ' | tr '\\n' ' ' | sed -E 's/ℹ //g; s/ \$//')\"; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $D/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-a-repeat-output.txt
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
} > $out/lab-a-load-output.txt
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
} > $out/lab-a-checkpoint-output.txt
cat $out/lab-a-repeat-output.txt $out/lab-a-load-output.txt $out/lab-a-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc '^[^ ]*node -e for\(;;\)')"
for port in 3745 3746; do
  echo "port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
