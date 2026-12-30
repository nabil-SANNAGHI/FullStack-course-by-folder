#!/usr/bin/env bash
# file: examples/5.5/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of Lab B (and their -run1 twins)
# in examples/5.5; run it to re-save them, then read `git diff`.
# Lab B (Section 5.5.12), copied from probe-lab-a.sh: the two new tests twice (durations
# removed), the shared suite against the sources of Lab A (BASE is the last commit before
# the lab), the interceptor swap run against the recording test in a scratch copy, ten
# more runs idle and ten under CPU load (eight busy loops; counts only), the checkpoint
# commands once (npm test, typecheck, the other suites, the diff stat) and the demo twice
# (ports 3745 to 3747). Every busy loop is a `timeout 600 node -e` child killed by its
# pid; the script ends by listing what is left. It reads the LIVE tree and edits only a
# scratch copy. New files need `git add -N` before the lab is committed, so that the
# diff stat shows them. The mutant runs are other scripts (probe-lab-b-mutants.sh,
# probe-lab-b-survivors.sh, probe-lab-b-hang.sh). Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.5
BASE=4f306e4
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
    echo "\$ node --test api-nest/dist/api-nest/test/{request-id,pipeline-order,\\"
    echo "    contract}.test.mjs"
    (cd acme-orders && timeout 120 node --enable-source-maps --test \
      $D/request-id.test.mjs $D/pipeline-order.test.mjs 2>&1) | keep
    echo '$ node --test api-nest/dist/api-nest/test/contract.test.mjs'
    (cd acme-orders && timeout 120 node --enable-source-maps --test \
      $D/contract.test.mjs 2>&1) | keep | grep -E '^ℹ (tests|pass|fail|skipped) '
  } > $out/lab-b-tests-output$r.txt
  timeout 90 bash $out/lab-b-demo.sh > $out/lab-b-demo-output$r.txt 2>&1
done
diff $out/lab-b-tests-output.txt $out/lab-b-tests-output-run1.txt && echo "tests identical"
diff $out/lab-b-demo-output.txt $out/lab-b-demo-output-run1.txt && echo "demo identical"
# What Lab B changed in files that already existed (-U0: only the changed lines).
{
  echo "\$ git diff -U0 $BASE -- <the nine files below>"
  git diff -U0 $BASE -- acme-orders/api-nest/src/app.module.mts \
    acme-orders/api-nest/src/nest-host.mts acme-orders/api-nest/src/tokens.mts \
    acme-orders/api-nest/src/health/health.controller.mts \
    acme-orders/api-nest/src/orders/orders.controller.mts \
    acme-orders/api-nest/src/pipeline/known-error.mts \
    acme-orders/api-contract/order-api.suite.mts \
    acme-orders/api-nest/test/contract.test.mts \
    acme-orders/api-nest/test/app-exception-filter.test.mts \
    | grep -v -e '^index ' -e '^--- ' -e '^+++ ' \
    | sed -E 's|^diff --git a/(\S+) .*|== \1|' | fold -s -w 88
} > $out/lab-b-diff-output.txt
# The shared suite against the sources of Lab A: the six files Lab B changed as they were
# at BASE, with the new suite (no `skip`): what the missing middleware and fallbacks do.
sc=$S/before
scratch "$sc"
for f in app.module.mts nest-host.mts tokens.mts health/health.controller.mts \
  orders/orders.controller.mts pipeline/known-error.mts; do
  git show $BASE:acme-orders/api-nest/src/$f > "$sc/api-nest/src/$f"
done
{
  echo '$ # the full suite against the sources of Lab A, in a scratch copy'
  build "$sc"
  (cd "$sc" && timeout -k 3 120 node --test $D/contract.test.mjs 2>&1) | keep \
    | grep -E '^(✖)|^ℹ (tests|pass|fail|skipped) '
} > $out/lab-b-before-output.txt
# Two scratch experiments. (1) The body parser on every route instead of POST /orders:
# the 405 cases that send a body fail (the parser answers first). (2) The two
# interceptors swapped: the test files of Lab A pass (that was the survivor); the
# recording test fails.
for r in "" "-run1"; do
sc=$S/parser$r
scratch "$sc"
file=api-nest/src/app.module.mts
{
  echo '$ # in a scratch copy: .forRoutes({ path: "orders", method: POST }) -> "{*splat}"'
  python3 - "$sc/$file" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
a = '.forRoutes({ path: "orders", method: RequestMethod.POST });'
assert s.count(a) == 1
open(p, "w").write(s.replace(a, '.forRoutes("{*splat}");'))
PY
  build "$sc"
  echo '$ node --test api-nest/dist/api-nest/test/contract.test.mjs'
  (cd "$sc" && timeout -k 3 120 node --test $D/contract.test.mjs 2>&1) | keep \
    | grep -E '^(✖)|^ℹ (tests|pass|fail|skipped) ' | sed -E 's/^✖ Nest app: /✖ /'
} > $out/lab-b-scratch-output$r.txt
sc=$S/order$r
scratch "$sc"
file=api-nest/src/pipeline/pipeline.module.mts
live0=$(sha256sum acme-orders/$file)
{
  echo
  echo '$ # in a scratch copy: swap the two APP_INTERCEPTOR lines of pipeline.module.mts'
  python3 - "$sc/$file" <<'PY'
import sys
p = sys.argv[1]
lines = open(p).read().split("\n")
i = next(n for n, l in enumerate(lines) if "useClass: LoggingInterceptor" in l)
lines[i], lines[i + 1] = lines[i + 1], lines[i]
open(p, "w").write("\n".join(lines))
PY
  grep -n 'APP_INTERCEPTOR,' "$sc/$file" | sed -E 's/^([0-9]+): +/line \1: /'
  build "$sc"
  echo '$ node --test <the six test files of Lab A>'
  (cd "$sc" && timeout -k 3 120 node --test $D/bearer-guard.test.mjs \
    $D/app-exception-filter.test.mjs $D/contract-pipe.test.mjs $D/interceptors.test.mjs \
    $D/binding.test.mjs $D/orders-controller.test.mjs 2>&1) | keep \
    | grep -E '^(✖)|^ℹ (tests|pass|fail|skipped) '
  echo '$ node --test api-nest/dist/api-nest/test/pipeline-order.test.mjs'
  (cd "$sc" && timeout -k 3 60 node --test $D/pipeline-order.test.mjs 2>&1) | keep \
    | grep -E '^(✖)|^ℹ (tests|pass|fail|skipped) '
  echo "the live module is unchanged: $([ "$live0" = "$(sha256sum acme-orders/$file)" ] && echo yes || echo NO)"
} >> $out/lab-b-scratch-output$r.txt
done
diff $out/lab-b-scratch-output.txt $out/lab-b-scratch-output-run1.txt && echo "scratch identical"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --enable-source-maps \\"
  echo "    --test $D/*.test.mjs; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $D/*.test.mjs \
      2>&1) | counts)"
  done
} > $out/lab-b-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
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
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*serve-nest.mjs')"
for port in 3745 3746 3747; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/health)"
done
