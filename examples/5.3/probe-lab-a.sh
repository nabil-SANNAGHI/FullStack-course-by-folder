#!/usr/bin/env bash
# file: examples/5.3/probe-lab-a.sh
# WARNING: this script overwrites the saved output files of Lab A (and their -run1 twins)
# in examples/5.3; run it to re-save them, then read `git diff`.
# Lab A (Section 5.3.11): the dry-run of the install against the pre-lab package.json,
# the TS2877 run, the build listing, the stale-output guard, the metadata guard under
# tsx, the new tests twice (durations removed), ten more runs idle and ten under CPU
# load (eight busy loops; counts only), the checkpoint commands once (npm test,
# typecheck, the other suites, the diff stat) and the demo twice (ports 3713 to 3715).
# Every busy loop is a `timeout 600 node -e` child killed by its pid; the script ends by
# listing what is left. It reads the LIVE tree; BASE is the last commit before the lab,
# so run it at the Lab A commit or later, before the lockfile changes again.
# The mutant runs are other scripts (probe-lab-a-mutants.sh, probe-lab-a-survivors.sh).
# Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$root/examples/5.3
BASE=39669a6
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
keep() { grep -E '^(✔|✖)|^ℹ (tests|pass|fail) ' | sed -E 's/ \([0-9.]+ms\)//'; }
counts() { grep -E '^ℹ (pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g; s/ $//'; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1)
for r in "" "-run1"; do
  { # 1. the install, read from the diff against the commit before the lab
    echo "\$ git diff --stat $BASE -- acme-orders/package.json acme-orders/package-lock.json"
    git diff --stat $BASE -- acme-orders/package.json acme-orders/package-lock.json
    echo "\$ git diff $BASE -- acme-orders/package-lock.json | grep -c '^+    \"node_modules/'"
    git diff $BASE -- acme-orders/package-lock.json | grep -c '^+    "node_modules/'
    echo "\$ git diff $BASE -- acme-orders/package-lock.json | grep '^-[^-]'"
    git diff $BASE -- acme-orders/package-lock.json | grep '^-[^-]'
  } > $out/lab-a-install-output$r.txt
  { # 2. the checked emit against the one that skips the check
    echo '$ cd acme-orders && npx tsc -p api-nest/tsconfig.build.json --outDir <temp>'
    (cd acme-orders && timeout 120 npx tsc -p api-nest/tsconfig.build.json \
      --outDir "$tmp/out$r" > "$tmp/tsc$r.txt" 2>&1; echo "exit code: $?")
    echo "TS2877 lines: $(grep -c 'error TS2877' "$tmp/tsc$r.txt")," \
      "other error lines: $(grep 'error TS' "$tmp/tsc$r.txt" | grep -vc TS2877)"
    grep -m1 'error TS2877' "$tmp/tsc$r.txt" | sed 's/: This import.*//' 
    echo "files emitted: $(find "$tmp/out$r" -type f | wc -l)"
    echo '$ cd acme-orders && npx tsc -p api-nest/tsconfig.build.json --noCheck \'
    echo '    --outDir <temp>'
    (cd acme-orders && timeout 120 npx tsc -p api-nest/tsconfig.build.json --noCheck \
      --outDir "$tmp/nocheck$r" 2>&1; echo "exit code: $?")
    echo "files emitted: $(find "$tmp/nocheck$r" -type f | wc -l)"
  } > $out/lab-a-build-output$r.txt
done
{
  echo '$ cd acme-orders && npm pkg get scripts.build:nest scripts.test:nest \'
  echo "    | fold -s -w 84 | sed 's/ *\$//'"
  (cd acme-orders && npm pkg get scripts.build:nest scripts.test:nest \
    | fold -s -w 84 | sed 's/ *$//')
} > $out/lab-a-scripts-output.txt
{
  echo '$ cd acme-orders && npm run build:nest && ls api-nest/dist api-nest/dist/api-nest'
  (cd acme-orders && npm run build:nest > /dev/null 2>&1 \
    && ls api-nest/dist api-nest/dist/api-nest)
  echo '$ cd acme-orders && ls api-nest/dist/api-nest/test'
  (cd acme-orders && ls api-nest/dist/api-nest/test)
} > $out/lab-a-dist-output.txt
{ # a stale compiled test from an earlier build: the clean step removes it
  echo "\$ cd acme-orders && echo \"throw new Error('stale')\" \\"
  echo '    > api-nest/dist/api-nest/test/stale.test.mjs \'
  echo '    && npm run test:nest | grep -E "^ℹ (tests|pass|fail) "; \'
  echo '    ls api-nest/dist/api-nest/test | grep -c stale'
  (cd acme-orders && echo "throw new Error('stale')" \
    > api-nest/dist/api-nest/test/stale.test.mjs \
    && timeout 120 npm run test:nest 2>&1 | grep -E '^ℹ (tests|pass|fail) '; \
    ls api-nest/dist/api-nest/test | grep -c stale)
} > $out/lab-a-stale-output.txt
{ # the metadata guard under tsx, which does not emit decorator metadata
  echo '$ cd acme-orders && npx tsx --test api-nest/test/app-module.test.mts 2>&1 \'
  echo "    | grep -o 'ERROR: .*'"
  (cd acme-orders && timeout 120 npx tsx --test api-nest/test/app-module.test.mts 2>&1 \
    | grep -o 'ERROR: .*')
  echo '$ cd acme-orders && npx tsx --tsconfig api-nest/tsconfig.json --test \'
  echo '    api-nest/test/app-module.test.mts 2>&1 \'
  echo '    | grep -E "^(✔|✖)|^ℹ (tests|pass|fail) |^  [+-] "'
  (cd acme-orders && timeout 120 npx tsx --tsconfig api-nest/tsconfig.json --test \
    api-nest/test/app-module.test.mts 2>&1 \
    | grep -E '^(✔|✖)|^ℹ (tests|pass|fail) |^  [+-] ' | sed -E 's/ \([0-9.]+ms\)//')
} > $out/lab-a-guard-output.txt
for r in "" "-run1"; do
  { echo '$ cd acme-orders && npm run test:nest'
    (cd acme-orders && timeout 120 npm run test:nest 2>&1 | keep)
  } > $out/lab-a-tests-output$r.txt
  timeout 90 bash $out/lab-a-demo.sh > $out/lab-a-demo-output$r.txt 2>&1
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
diff $out/lab-a-build-output.txt $out/lab-a-build-output-run1.txt && echo "build identical"
diff $out/lab-a-install-output.txt $out/lab-a-install-output-run1.txt \
  && echo "install identical"
dist="api-nest/dist/api-nest/test"
tests="$dist/providers.test.mjs $dist/orders-service.test.mjs $dist/app-module.test.mjs"
{
  echo "\$ cd acme-orders && for i in \$(seq 1 10); do node --enable-source-maps \\"
  echo "    --test $dist/*.test.mjs; done"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $tests \
      2>&1) | counts)"
  done
} > $out/lab-a-repeat-output.txt
# Under load: eight busy loops, started here, stopped by pid.
busy=()
for i in 1 2 3 4 5 6 7 8; do timeout 600 node -e 'for(;;){}' & busy+=($!); done
{
  echo "\$ # the same ten runs while eight busy processes share $(nproc) CPUs"
  for i in $(seq 1 10); do
    echo "run $i: $( (cd acme-orders && timeout 120 node --enable-source-maps --test $tests \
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
} > $out/lab-a-checkpoint-output.txt
{
  echo '$ cd acme-orders && find api-nest -path api-nest/dist -prune -o -type f -print | sort'
  (cd acme-orders && find api-nest -path api-nest/dist -prune -o -type f -print | sort)
} > $out/lab-a-files-output.txt
cat $out/lab-a-repeat-output.txt $out/lab-a-load-output.txt $out/lab-a-checkpoint-output.txt
echo "busy loops left: $(pgrep -fc 'node -e for\(;;\)')"
echo "app left: $(pgrep -fc '^[^ ]*node .*examples/5.3/')"
for port in 3713 3714 3715; do
  echo "port $port answers: $(curl -s -o /dev/null -m 2 -w '%{http_code}' \
    http://127.0.0.1:$port/orders/x)"
done
