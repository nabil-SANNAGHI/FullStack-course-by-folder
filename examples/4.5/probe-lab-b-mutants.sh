#!/usr/bin/env bash
# file: examples/4.5/probe-lab-b-mutants.sh
# Lab B (4.5.12): eight mutants, each applied to a copy of one lab file, run against the
# thirteen new tests, then reverted. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
store=acme-orders/server/src/store/file-store.mts
bin=acme-orders/server/bin/import-orders.mts
run=acme-orders/server/src/store/import-run.mts
tests="server/test/file-store.test.mts server/test/import-run.test.mts"
backup=$(mktemp -d)
cp $store $backup/file-store.mts
cp $bin $backup/import-orders.mts
cp $run $backup/import-run.mts
restore() {
  cp $backup/file-store.mts $store
  cp $backup/import-orders.mts $bin
  cp $backup/import-run.mts $run
}
trap 'restore; rm -rf "$backup"' EXIT

# mutant <name> <file> <old> <new> [<old2> <new2>]: replace each text once, run,
# report, restore.
mutant() {
  python3 - "${@:2}" <<'PY'
import sys
path, *pairs = sys.argv[1:]
text = open(path).read()
for old, new in zip(pairs[0::2], pairs[1::2]):
    assert text.count(old) == 1, "pattern not found exactly once: " + old
    text = text.replace(old, new)
open(path, "w").write(text)
PY
  echo "mutant: $1"
  (cd acme-orders && timeout 120 node --test $tests 2>&1 |
    grep -E "^(✖ [a-z0-9-]|ℹ (pass|fail))" | grep -v "^✖ failing" |
    sed "s/ ([0-9.]*ms)//" | sort -u)
  restore
}

{
  echo "node $(node -v)"
  mutant "no reopen after compact" $store \
    $'        await handle.close();\n        handle = await open(file, "a");\n' ""
  mutant "accept a damaged middle line" $store \
    $'        if (bad !== undefined) throw new StoreCorruptionError(number - 1, bad);\n' \
    ""
  mutant "no repair of the torn tail" $store \
    "  if (!terminated) {" "  if (false) {"
  mutant "no serial chain" $store \
    "    const run = chain.then(task);" "    const run = task();"
  mutant "repair when dropped, not when unterminated" $store \
    "  if (!terminated) {" "  if (dropped) {"
  mutant "assertOpen() removed from put" $store \
    $'      serial(async () => {\n        assertOpen();\n        await handle.append' \
    $'      serial(async () => {\n        await handle.append'
  mutant "--help exits 1" $run \
    $'    io.stdout.write(USAGE);\n    return 0;' \
    $'    io.stdout.write(USAGE);\n    return 1;'
  mutant "exit with process.exit" $bin \
    $'process.exitCode = await runImport({' $'process.exit(await runImport({' \
    $'\n});\n' $'\n}));\n'
} > $out/lab-b-mutants-output.txt 2>&1
