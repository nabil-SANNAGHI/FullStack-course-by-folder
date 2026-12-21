#!/usr/bin/env bash
# file: examples/4.5/probe-lab-b.sh
# Lab B (4.5.12): the new tests twice, ten more times (counts only), the whole suite
# once, the shell session, and the failing first draft. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
tests="server/test/file-store.test.mts server/test/import-run.test.mts"
cd acme-orders || exit 1
for r in "" "-run1"; do
  {
    echo "node $(node -v)"
    echo "\$ node --test $tests"
    timeout 120 node --test $tests 2>&1 |
      grep -E "^(✔|✖|ℹ (tests|pass|fail))" | sed "s/ ([0-9.]*ms)//"
  } > ../$out/lab-b-tests-output$r.txt 2>&1
done
{
  echo "\$ node --test server/test/file-store.test.mts"
  timeout 120 node --test server/test/file-store.test.mts 2>&1 |
    grep -E "^ℹ (tests|pass|fail)"
} > ../$out/lab-b-store-tests-output.txt 2>&1
{
  for i in 1 2 3 4 5 6 7 8 9 10; do
    echo "run $i: $(timeout 120 node --test $tests 2>&1 |
      grep -E "^ℹ (pass|fail)" | tr '\n' ' ')"
  done
} > ../$out/lab-b-ten-runs-output.txt 2>&1
{
  echo '$ npm test'
  timeout 300 npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"
  echo '$ npm run typecheck; echo $?'
  timeout 300 npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E "^ℹ (tests|pass|fail)"
} > ../$out/lab-b-suite-output.txt 2>&1
cd .. || exit 1

# The shell session: real processes, real exit codes. Stores live in the repo root
# for the session and are removed.
bin=acme-orders/server/bin/import-orders.mts
import_orders() { timeout 60 node $bin "$@"; }
good=$out/lab-b-good.ndjson
bad=$out/lab-b-bad.ndjson
for r in "" "-run1"; do
rm -rf lab-b-store lab-b-store2 lab-b-store3
{
  echo "\$ import_orders() { node $bin \"\$@\"; }"
  echo "\$ import_orders --file $good --store lab-b-store; echo \$?"
  import_orders --file $good --store lab-b-store; echo $?
  echo "\$ wc -l < lab-b-store/orders.ndjson"
  wc -l < lab-b-store/orders.ndjson
  echo "\$ import_orders --file $good --store lab-b-store; echo \$?"
  import_orders --file $good --store lab-b-store; echo $?
  echo "\$ wc -l < lab-b-store/orders.ndjson"
  wc -l < lab-b-store/orders.ndjson
  echo "\$ import_orders --file $bad --store lab-b-store2; echo \$?"
  import_orders --file $bad --store lab-b-store2; echo $?
  echo "\$ wc -l < lab-b-store2/orders.ndjson"
  wc -l < lab-b-store2/orders.ndjson
  echo "\$ import_orders --file $out/missing.ndjson --store lab-b-store2; echo \$?"
  import_orders --file $out/missing.ndjson --store lab-b-store2; echo $?
  echo "\$ import_orders --nope > /dev/null; echo \$?"
  import_orders --nope > /dev/null; echo $?
  echo "\$ cat $good | import_orders --store lab-b-store3; echo \$?"
  cat $good | import_orders --store lab-b-store3; echo $?
} > $out/lab-b-shell-output$r.txt 2>&1
rm -rf lab-b-store lab-b-store2 lab-b-store3
done

# The failing first draft: the stream is made before the store opens. Patch, run the
# import tests, restore (even on interruption).
f=acme-orders/server/src/store/import-run.mts
cp $f $f.orig
trap 'mv "$f.orig" "$f"' EXIT
python3 - "$f" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
s = s.replace("  let imported = 0;\n  try {\n",
  "  let imported = 0;\n"
  "  const source = file === undefined ? io.stdin : createReadStream(file);\n"
  "  try {\n")
s = s.replace("      file === undefined ? io.stdin : createReadStream(file),\n",
  "      source,\n")
open(p, "w").write(s)
PY
for r in "" "-run1"; do
{
  echo "\$ node --test server/test/import-run.test.mts"
  (cd acme-orders && timeout 120 node --test server/test/import-run.test.mts 2>&1 |
    grep -E "^(✔|✖|ℹ (tests|pass|fail))|^  \[Error" | sed "s/ ([0-9.]*ms)//" |
    sed -e "s/import-[A-Za-z0-9]*/import-XXXXXX/" -e "s/ { errno.*//")
} > $out/lab-b-early-stream-output$r.txt 2>&1
done
for name in lab-b-tests lab-b-shell lab-b-early-stream; do
  diff $out/$name-output.txt $out/$name-output-run1.txt \
    && echo "$name: two runs identical"
done
