#!/usr/bin/env bash
# file: examples/5.4/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of Lab B (and their -run1 twins)
# in examples/5.4; run it to re-save them, then read `git diff`.
# Lab B (Section 5.4.12): the new test files twice (durations removed), the class-validator
# comparison and the two Express probes twice, the differences table twice, the demo twice (ports 3728 to 3730), ten
# more runs of the whole api-nest suite idle and ten under CPU load (eight busy loops;
# counts only), the checkpoint commands once (npm test, typecheck, the other suites, the
# diff stat) and the file list. Every busy loop is a `timeout 600 node -e` child killed
# by its pid; the script ends by listing what is left. It reads the LIVE tree; BASE is
# the last commit before the lab, so `git diff --stat` shows the lab (new files need
# `git add -N` before the lab is committed). The mutant runs are other scripts
# (probe-lab-b-mutants.sh, probe-lab-b-survivors.sh).
# Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.4
BASE=a9aa099
keep() { grep -E '^(✔|✖|﹣)|^ℹ (tests|pass|fail|skipped) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail|skipped) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
dist="api-nest/dist/api-nest/test"
for r in "" "-run1"; do
  { echo '$ cd acme-orders && node --enable-source-maps --test \'
    echo "    $dist/{store-exports,host-settings,contract}.test.mjs"
    echo '    # output folded with fold -s -w 88 to meet the 90-column rule'
    (cd acme-orders && timeout 120 node --enable-source-maps --test \
      $dist/{store-exports,host-settings,contract}.test.mjs 2>&1 | keep | fold -s -w 88)
  } > $out/lab-b-tests-output$r.txt
  for ex in dto-comparison/dto-comparison:dto-comparison express-settings:express-settings \
    body-parser:body-parser; do
    src=${ex%%:*}; name=${ex##*:}
    { echo "\$ node scripts/run-nest-example.mjs examples/5.4/$src.mts"
      timeout 120 node scripts/run-nest-example.mjs examples/5.4/$src.mts 2>&1
    } > $out/$name-output$r.txt
  done
  { echo '$ node examples/5.4/lab-b-differences.mts'
    timeout 120 node examples/5.4/lab-b-differences.mts 2>&1
  } > $out/lab-b-differences-output$r.txt
  timeout 90 bash $out/lab-b-demo.sh > $out/lab-b-demo-output$r.txt 2>&1
done
for f in lab-b-tests dto-comparison express-settings body-parser lab-b-differences \
  lab-b-demo; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f identical"
done
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --enable-source-maps \\"
  echo "    --test $dist/*.test.mjs; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $dist/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $dist/*.test.mjs \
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
{
  echo '$ cd acme-orders && git diff --name-status a9aa099 -- . ":!api-nest/dist" | sort -k2'
  (cd acme-orders && git diff --name-status $BASE -- . ':!api-nest/dist' | sort -k2)
} > $out/lab-b-files-output.txt
cat $out/lab-b-repeat-output.txt $out/lab-b-load-output.txt $out/lab-b-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*examples/5.4/')"
for port in 3728 3729 3730; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
