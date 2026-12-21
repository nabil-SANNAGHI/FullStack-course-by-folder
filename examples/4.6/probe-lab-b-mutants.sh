#!/usr/bin/env bash
# file: examples/4.6/probe-lab-b-mutants.sh
# Lab B (4.6.12): mutants of server-events.mts, each run against the seven new
# tests, then reverted. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
src=acme-orders/server/src/events/server-events.mts
tests="server/test/server-events.test.mts"
backup=$(mktemp -d)
cp $src $backup/server-events.mts
restore() { cp $backup/server-events.mts $src; }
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
    grep -E "^(✖ |ℹ (pass|fail|cancelled))" | grep -v "^✖ failing" |
    sed "s/ ([0-9.]*ms)//" | sort -u)
  restore
}

{
  echo "node $(node -v)"
  mutant "no captureRejections" "super({ captureRejections: true });" "super();"
  mutant "a throwing listener breaks the put" \
    "} catch (error) {" "} catch (error) {
    throw error;"
  mutant "emit before the write completes" \
    "await store.put(order);
      publish(events, { ref: order.ref, requestId: getContext()?.requestId });" \
    "publish(events, { ref: order.ref, requestId: getContext()?.requestId });
      await store.put(order);"
  mutant "subscription is never removed" \
    "() => void untyped.off(name, listener)" "() => {}"
  mutant "no warning when nobody listens for 'error'" \
    "else process.emitWarning(reason);" ""
  mutant "request id read before the write" \
    "await store.put(order);
      publish(events, { ref: order.ref, requestId: getContext()?.requestId });" \
    "const requestId = getContext()?.requestId;
      await store.put(order);
      publish(events, { ref: order.ref, requestId });"
  mutant "emit name changed to order.created" \
    'events.emit("order.stored", event);' 'events.emit("order.created" as never, event);'
  mutant "publish in finally (an event even when the put fails)" \
    "await store.put(order);
      publish(events, { ref: order.ref, requestId: getContext()?.requestId });" \
    "try { await store.put(order); } finally {
        publish(events, { ref: order.ref, requestId: getContext()?.requestId });
      }"
  mutant "compact does nothing" "compact: () => store.compact()," \
    "compact: async () => {},"
  mutant "logSize always 0" "return store.logSize;" "return 0;"
  mutant "repairedTail always false" "return store.repairedTail;" "return false;"
  mutant "async disposal does nothing" \
    "[Symbol.asyncDispose]: () => store.close()," \
    "[Symbol.asyncDispose]: async () => {},"
  mutant "a non-Error throw is not wrapped" \
    "const reason = error instanceof Error ? error : new Error(String(error));" \
    "const reason = error as Error;"
} > $out/lab-b-mutants-output.txt 2>&1
