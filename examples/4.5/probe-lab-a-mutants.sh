#!/usr/bin/env bash
# file: examples/4.5/probe-lab-a-mutants.sh
# Lab A (4.5.11): eight mutants, each applied to a lab file, run against the nine new
# tests (atomic-write 5, ndjson 4), then reverted. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
atomic=acme-orders/server/src/store/atomic-write.mts
lines=acme-orders/server/src/store/ndjson.mts
tests="server/test/atomic-write.test.mts server/test/ndjson.test.mts"
backup=$(mktemp -d)
cp $atomic $backup/atomic-write.mts
cp $lines $backup/ndjson.mts
restore() { cp $backup/atomic-write.mts $atomic; cp $backup/ndjson.mts $lines; }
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
    grep -E "^(✖ |ℹ (pass|fail))" | grep -v "^✖ failing" |
    sed "s/ ([0-9.]*ms)//" | sort -u)
  restore
}

{
  echo "node $(node -v)"
  mutant "chunk.toString() per chunk" $lines \
    "held += decoder.write(chunk);" "held += chunk.toString();"
  mutant "no cleanup of the temporary" $atomic \
    $'    await rm(temp, { force: true });\n    throw error;' "    throw error;"
  mutant "no rename" $atomic $'    await rename(temp, target);\n' ""
  mutant "both sync() calls removed" $atomic \
    "      await handle.sync(); // data to the device before the name changes" "" \
    "  await directory.sync();" ""
  mutant '"wx" changed to "w"' $atomic '"wx"' '"w"'
  mutant "cap check removed in flush" $lines \
    "      if (held.length > maxLineChars) callback(" "      if (false) callback("
  mutant "decoder.end() removed in flush" $lines \
    "      held += decoder.end();" '      held += "";'
  mutant "temporary counter fixed at 0" $atomic '${counter++}' '0'
} > $out/lab-a-mutants-output.txt 2>&1
