#!/usr/bin/env bash
# file: examples/5.10/probe-lab-b.sh
# WARNING: this script overwrites the saved output files of Lab A (and their -run1 twins)
# in examples/5.10; run it to re-save them, then read `git diff`.
# Lab A (Section 5.10.11), adapted from examples/5.9/probe-lab-b.sh: the Nest suite twice
# (durations removed), ten more runs idle and ten under CPU load (eight busy loops on 4
# CPUs; counts only), the checkpoint commands once (npm test, typecheck, the other suites,
# the diff stat) and the negative control of production-deps; the image run is lab-b-image.sh. Every busy loop is a
# `timeout 600 node -e` child killed by its pid; the script ends by listing what is left.
# It reads the LIVE tree (Lab B, its files added with `git add -N`)
# and edits nothing. New files need `git add -N` before the lab is committed, so that the
# diff stat shows them. The mutant runs are other scripts (probe-lab-b-mutants.sh,
# probe-lab-b-survivors.sh, probe-lab-b-hang.sh). Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.10
BASE=ba2a8c0
D=api-nest/dist/api-nest/test
keep() { grep -E '^(✔|✖|﹣)|^ℹ (tests|pass|fail|skipped) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail|skipped) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
{
  echo "\$ git diff --stat $BASE -- acme-orders/package.json acme-orders/package-lock.json"
  git diff --stat $BASE -- acme-orders/package.json acme-orders/package-lock.json
  echo "\$ git diff -U0 $BASE -- acme-orders/package.json | grep '^[+-] '"
  git diff -U0 $BASE -- acme-orders/package.json | grep '^[+-] '
  echo "\$ git diff -U0 $BASE -- acme-orders/package-lock.json | grep -cE '^\+    \"node_modules/'"
  git diff -U0 $BASE -- acme-orders/package-lock.json | grep -cE '^\+    "node_modules/'
  echo "\$ git diff -U0 $BASE -- acme-orders/package-lock.json | grep -E '^-' | grep -v '^---'"
  git diff -U0 $BASE -- acme-orders/package-lock.json | grep -E '^-' | grep -v '^---'
  # the commands of probe-build.sh (Section 5.10.8), in a copy of the two files
  T=$(mktemp -d); cp acme-orders/package.json acme-orders/package-lock.json "$T/"
  echo "\$ npm pkg get devDependencies.@nestjs/microservices dependencies.@nestjs/microservices"
  (cd "$T" && npm pkg get devDependencies.@nestjs/microservices \
    dependencies.@nestjs/microservices 2>&1)
  echo "\$ npm ci --omit=dev --dry-run | grep microservices"
  (cd "$T" && npm ci --omit=dev --dry-run --ignore-scripts --no-audit --no-fund 2>&1 \
    | grep microservices)
  rm -rf "$T"
} > $out/lab-b-dependency-output.txt
{ # the negative control: production-deps.test.mjs run with another package.json and lock
  t=api-nest/dist/api-nest/test/production-deps.test.mjs
  control() { # label, package.json text file, lock text file
    local dir; dir=$(mktemp -d)
    cp "$2" "$dir/package.json"; cp "$3" "$dir/package-lock.json"
    ln -s "$root/acme-orders/api-nest" "$dir/api-nest"
    echo "$1"
    (cd "$dir" && timeout 60 node --enable-source-maps --test "$root/acme-orders/$t" 2>&1) \
      | grep -E "^(✔|✖)|^ℹ (pass|fail) |^  \+   '" | grep -v 'failing tests' \
      | sed -E 's/ \([0-9.]+ms\)//' | awk '!seen[$0]++'
    rm -rf "$dir"
  }
  tmp=$(mktemp -d)
  echo "\$ the same test, four package.json and lock files in turn (cwd is a scratch folder)"
  control "1. the files of Lab B:" acme-orders/package.json acme-orders/package-lock.json
  git show $BASE:acme-orders/package.json > $tmp/old.json
  git show $BASE:acme-orders/package-lock.json > $tmp/old-lock.json
  control "2. the files of Section 5.10.11 (microservices in devDependencies):" \
    $tmp/old.json $tmp/old-lock.json
  node -e '
    const fs = require("node:fs");
    const move = (o) => { const v = o.dependencies["@nestjs/microservices"];
      delete o.dependencies["@nestjs/microservices"];
      o.devDependencies["@nestjs/microservices"] = v; return o; };
    const pkg = move(JSON.parse(fs.readFileSync("acme-orders/package.json", "utf8")));
    fs.writeFileSync(process.argv[1] + "/moved.json", JSON.stringify(pkg, null, 2) + "\n");
    const lock = JSON.parse(fs.readFileSync("acme-orders/package-lock.json", "utf8"));
    move(lock.packages[""]);
    fs.writeFileSync(process.argv[1] + "/moved-lock.json", JSON.stringify(lock, null, 2) + "\n");
  ' $tmp
  control "3. Lab B's files with only microservices moved back, package.json and lock:" \
    $tmp/moved.json $tmp/moved-lock.json
  control "4. Lab B's package.json with the lock left behind:" \
    $tmp/moved.json acme-orders/package-lock.json
  rm -rf $tmp
} > $out/lab-b-negative-control-output.txt
for r in "" "-run1"; do
  { echo '$ cd acme-orders && npm run test:nest | grep -E "^ℹ (tests|pass|fail|skipped) "'
    (cd acme-orders && timeout 120 npm run test:nest 2>&1 \
      | grep -E '^ℹ (tests|pass|fail|skipped) ')
    echo '$ cd acme-orders && for f in adapters dockerfile production-deps \'
    echo '    upgrade-checklist; do node --test api-nest/dist/api-nest/test/$f.test.mjs; done'
    for f in adapters dockerfile production-deps upgrade-checklist; do
      (cd acme-orders && timeout 120 node --enable-source-maps --test $D/$f.test.mjs 2>&1) \
        | keep | grep -E '^(✔|✖|﹣)|^ℹ tests '
    done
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
for port in 3746 3747; do
  echo "port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/livez)"
done
