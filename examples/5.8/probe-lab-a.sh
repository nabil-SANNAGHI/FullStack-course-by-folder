#!/usr/bin/env bash
# file: examples/5.8/probe-lab-a.sh
# WARNING: this script overwrites the saved output files of Lab A (and their -run1 twins)
# in examples/5.8; run it to re-save them, then read `git diff`.
# Lab A (Section 5.8.11), adapted from examples/5.7/probe-lab-a.sh: the Nest suite twice
# (durations removed), the two existing test files that Lab A edits as they were before
# (BASE is the last commit before the lab) run against the new sources in a scratch copy,
# ten more runs idle and ten under CPU load (eight busy loops on 4 CPUs; counts only),
# the checkpoint commands once (npm test, typecheck, the other suites, the diff stat) and
# the demo twice (ports 3745 to 3747). Every busy loop is a `timeout 600 node -e` child
# killed by its pid; the script ends by listing what is left. It reads the LIVE tree
# (Lab A as committed; after Section 5.8.12 it reads Lab B's tree) and edits only a
# scratch copy. New files need `git add -N` before the lab is committed, so that the
# diff stat shows them. The mutant runs are other scripts (probe-lab-a-mutants.sh,
# probe-lab-a-survivors.sh). Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.8
BASE=f5a7c5b
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
D=api-nest/dist/api-nest/test
keep() { grep -E '^(✔|✖|﹣)|^ℹ (tests|pass|fail|skipped) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail|skipped) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
scratch() { # a scratch copy of acme-orders with the LIVE sources and tests, no dist
  local sc=$1
  mkdir -p "$sc"
  cp -a acme-orders/package.json acme-orders/tsconfig.json acme-orders/src \
    acme-orders/server acme-orders/api-express acme-orders/api-contract \
    acme-orders/api-nest "$sc/"
  rm -rf "$sc/api-nest/dist"
  ln -s "$root/acme-orders/node_modules" "$sc/node_modules"
}
build() { (cd "$1" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck \
  > /dev/null 2>&1; echo "build exit: $?"); }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
for r in "" "-run1"; do
  { echo '$ cd acme-orders && npm run test:nest | grep -E "^ℹ (tests|pass|fail|skipped) "'
    (cd acme-orders && timeout 120 npm run test:nest 2>&1 \
      | grep -E '^ℹ (tests|pass|fail|skipped) ')
    echo "\$ node --test api-nest/dist/api-nest/test/{memory-queue,job-lock,\\"
    echo "    nightly-export,order-stored,jobs-module}.test.mjs"
    (cd acme-orders && timeout 120 node --enable-source-maps --test \
      $D/memory-queue.test.mjs $D/job-lock.test.mjs $D/nightly-export.test.mjs \
      $D/order-stored.test.mjs $D/jobs-module.test.mjs 2>&1) | keep
  } > $out/lab-a-tests-output$r.txt
  timeout 90 bash $out/lab-a-demo.sh > $out/lab-a-demo-output$r.txt 2>&1
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
# What Lab A changed in the existing test files (-U0: only the changed lines).
{
  echo "\$ git diff -U0 $BASE -- <the two existing test files>"
  git diff -U0 $BASE -- acme-orders/api-nest/test/orders-service.test.mts \
    acme-orders/api-nest/test/app-module.test.mts \
    | grep -v -e '^index ' -e '^--- ' -e '^+++ ' \
    | sed -E 's|^diff --git a/(\S+) .*|== \1|' | fold -s -w 88
} > $out/lab-a-diff-output.txt
# The two existing test files as they were at BASE, against the new sources: what the
# fourth constructor parameter does to a test that builds the service by hand.
sc=$S/before
scratch "$sc"
for f in orders-service app-module; do
  git show $BASE:acme-orders/api-nest/test/$f.test.mts > "$sc/api-nest/test/$f.test.mts"
done
# the tests that Lab A added are not "existing"
rm -f "$sc"/api-nest/test/{memory-queue,job-lock,nightly-export,order-stored,jobs-module}.test.mts \
  "$sc"/api-nest/test/jobs-helpers.mts
{
  echo "\$ git diff --stat $BASE -- acme-orders/api-nest/test"
  git diff --stat $BASE -- acme-orders/api-nest/test
  echo '$ # the old test files against the new sources, in a scratch copy'
  build "$sc"
  (cd "$sc" && timeout -k 3 120 node --test $D/*.test.mjs 2>&1) | keep \
    | grep -E '^(✖)|^ℹ (tests|pass|fail|skipped) ' | awk '/^✖ failing tests:/{exit} 1'
} > $out/lab-a-before-output.txt
# The contract: a scratch copy whose memory lock lost the exact millisecond of its expiry
# (`>` became `>=`). The type check and the build accept it; the lock tests fail.
sc=$S/guard
scratch "$sc"
file=api-nest/src/jobs/job-lock.mts
live0=$(sha256sum acme-orders/$file)
{
  echo "\$ sed -i 's/current.expiresAt > now()/current.expiresAt >= now()/' \\"; echo "    $file"
  sed -i 's/current.expiresAt > now()/current.expiresAt >= now()/' "$sc/$file"
  grep -c 'current.expiresAt >= now()' "$sc/$file" | sed 's/^/changed lines: /'
  echo '$ npx tsc -p api-nest --noEmit; echo $?'
  (cd "$sc" && node_modules/.bin/tsc -p api-nest --noEmit > /dev/null 2>&1; echo $?)
  echo '$ npm run build:nest && node --test \'
  echo '    api-nest/dist/api-nest/test/job-lock.test.mjs'
  build "$sc"
  (cd "$sc" && timeout -k 3 60 node --test $D/job-lock.test.mjs 2>&1) \
    | keep | grep -E '^(✖)|^ℹ (tests|pass|fail|skipped) ' | awk '/^✖ failing tests:/{exit} 1'
  echo "the live lock is unchanged: $([ "$live0" = "$(sha256sum acme-orders/$file)" ] && echo yes || echo NO)"
} > $out/lab-a-guard-output.txt
# The import: a scratch copy whose queue imports `retry` by a relative path. The build
# then holds two copies of AppError (src/lib/errors.mts for `acme-orders`, and a compiled
# copy under dist for the relative import), `instanceof AppError` is false across them,
# and nothing is retried.
sc=$S/import
scratch "$sc"
file=api-nest/src/jobs/memory-queue.mts
{
  echo "\$ sed -i 's|\"#lib/retry.mts\"|\"../../../src/lib/retry.mts\"|' \\"; echo "    $file"
  sed -i 's|"#lib/retry.mts"|"../../../src/lib/retry.mts"|' "$sc/$file"
  grep -n 'retry.mts' "$sc/$file"
  echo '$ npx tsc -p api-nest --noEmit; echo $?'
  (cd "$sc" && node_modules/.bin/tsc -p api-nest --noEmit > /dev/null 2>&1; echo $?)
  echo '$ npm run build:nest && node --test \'
  echo '    api-nest/dist/api-nest/test/memory-queue.test.mjs'
  build "$sc"
  (cd "$sc" && timeout -k 3 60 node --test $D/memory-queue.test.mjs 2>&1) \
    | keep | grep -E '^(✖)|^ℹ (tests|pass|fail|skipped) ' | awk '/^✖ failing tests:/{exit} 1'
} > $out/lab-a-import-output.txt
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --enable-source-maps \\"
  echo "    --test $D/*.test.mjs; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $D/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-a-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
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
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
for port in 3745 3746 3747; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
