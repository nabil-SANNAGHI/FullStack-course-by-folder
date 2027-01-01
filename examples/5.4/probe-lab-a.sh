#!/usr/bin/env bash
# file: examples/5.4/probe-lab-a.sh
# WARNING: this script overwrites the saved output files of Lab A (and their -run1 twins)
# in examples/5.4; run it to re-save them, then read `git diff`.
# Lab A (Section 5.4.11): the new tests twice (durations removed), the guard test run in a
# scratch copy whose body parameter lost its pipe, the file list, ten more runs idle and
# ten under CPU load (eight busy loops; counts only), the checkpoint commands once
# (npm test, typecheck, the other suites, the diff stat) and the demo twice (ports 3725
# to 3727). Every busy loop is a `timeout 600 node -e` child killed by its pid; the script
# ends by listing what is left. It reads the LIVE tree and edits only a scratch copy;
# BASE is the last commit before the lab, so `git diff --stat` shows the lab (new files
# need `git add -N` before the lab is committed). The mutant runs are other scripts
# (probe-lab-a-mutants.sh, probe-lab-a-survivors.sh, probe-lab-a-hang.sh).
# Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.4
BASE=6f059d5
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
keep() { grep -E '^(✔|✖)|^ℹ (tests|pass|fail) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
for r in "" "-run1"; do
  { echo '$ cd acme-orders && npm run test:nest'
    (cd acme-orders && timeout 120 npm run test:nest 2>&1 | keep)
  } > $out/lab-a-tests-output$r.txt
  timeout 90 bash $out/lab-a-demo.sh > $out/lab-a-demo-output$r.txt 2>&1
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
# The guard: a scratch copy whose body parameter lost its pipe. The type check and the
# build accept it; the guard test (and the HTTP test) fail.
sc=$S/acme-orders
mkdir "$sc"
cp -a acme-orders/package.json acme-orders/tsconfig.json acme-orders/src acme-orders/server \
  acme-orders/api-express acme-orders/api-nest "$sc/"
rm -rf "$sc/api-nest/dist"
ln -s "$root/acme-orders/node_modules" "$sc/node_modules"
file=api-nest/src/orders/orders.controller.mts
live0=$(sha256sum acme-orders/$file)
{
  echo '$ sed -i "s/, pipes: \[coded(\"INVALID_ORDER\")\]//" \'
  echo "    $file"
  sed -i 's/, pipes: \[coded("INVALID_ORDER")\]//' "$sc/$file"
  grep -c 'INVALID_ORDER' "$sc/$file" | sed 's/^/INVALID_ORDER left in the file: /'
  echo '$ npx tsc -p api-nest --noEmit; echo $?'
  (cd "$sc" && node_modules/.bin/tsc -p api-nest --noEmit > /dev/null 2>&1; echo $?)
  echo '$ npm run build:nest && node --test api-nest/dist/api-nest/test/binding.test.mjs'
  (cd "$sc" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck \
    > /dev/null 2>&1; echo "build exit: $?")
  (cd "$sc" && timeout 60 node --test api-nest/dist/api-nest/test/binding.test.mjs 2>&1 \
    | grep -E "^(✔|✖)|^ℹ (tests|pass|fail) |^ +[+-] " | sed -E 's/ \([0-9.]+ms\)//')
  echo '$ node --test api-nest/dist/api-nest/test/orders-controller.test.mjs'
  (cd "$sc" && timeout 60 node --test api-nest/dist/api-nest/test/orders-controller.test.mjs \
    2>&1 | grep -E "^(✔|✖)|^ℹ (tests|pass|fail) " | sed -E 's/ \([0-9.]+ms\)//')
  echo "the live controller is unchanged: $([ "$live0" = "$(sha256sum acme-orders/$file)" ] && echo yes || echo NO)"
} > $out/lab-a-guard-output.txt
dist="api-nest/dist/api-nest/test"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --enable-source-maps \\"
  echo "    --test $dist/*.test.mjs; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $dist/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-a-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $dist/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-a-load-output.txt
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
  echo "\$ git diff --stat $BASE -- acme-orders"
  git diff --stat $BASE -- acme-orders
} > $out/lab-a-checkpoint-output.txt
{
  echo '$ cd acme-orders && find api-nest -path api-nest/dist -prune -o -type f -print | sort'
  (cd acme-orders && find api-nest -path api-nest/dist -prune -o -type f -print | sort)
} > $out/lab-a-files-output.txt
cat $out/lab-a-repeat-output.txt $out/lab-a-load-output.txt $out/lab-a-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*examples/5.4/')"
for port in 3725 3726 3727; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
