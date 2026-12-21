#!/usr/bin/env bash
# file: examples/4.6/probe-lab-a-mutants.sh
# Lab A (4.6.11): eight mutants of request-context.mts, each run against the six new
# tests, then reverted. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
src=acme-orders/server/src/context/request-context.mts
tests="server/test/request-context.test.mts"
backup=$(mktemp -d)
cp $src $backup/request-context.mts
restore() { cp $backup/request-context.mts $src; }
trap 'restore; rm -rf "$backup"' EXIT

# mutant <name> <old> <new> [<old2> <new2> ...]: replace each text once, run, report,
# restore.
mutant() {
  python3 - $src "${@:2}" <<'PY'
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
  mutant "enterWith instead of run" \
    "return storage.run(Object.freeze({ ...context }), fn);" \
    "storage.enterWith(Object.freeze({ ...context })); return fn();"
  mutant "bindContext returns fn unbound" \
    "return AsyncLocalStorage.bind(fn);" "return fn;"
  mutant "no freeze, no copy" "Object.freeze({ ...context })" "context"
  mutant "frozen but not copied" "Object.freeze({ ...context })" "Object.freeze(context)"
  mutant "requireContext does not throw" \
    "if (context === undefined) throw new MissingContextError();" ""
  mutant "one module variable instead of AsyncLocalStorage" \
    "const storage = new AsyncLocalStorage<RequestContext>();" \
    "const storage = new AsyncLocalStorage<RequestContext>();
let current: RequestContext | undefined;" \
    "return storage.run(Object.freeze({ ...context }), fn);" \
    "const before = current; current = Object.freeze({ ...context });
  try { return fn(); } finally { current = before; }" \
    "return storage.getStore();" "return current;" \
    "const context = storage.getStore();" "const context = current;"
  mutant "error message changed" \
    "no request context: call this inside withContext" "nothing"
  mutant "error name removed" '    this.name = "MissingContextError";' ""
} > $out/lab-a-mutants-output.txt 2>&1
