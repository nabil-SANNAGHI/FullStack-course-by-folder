#!/usr/bin/env bash
# file: examples/4.3/probe-lab-b.sh
# Lab B (Section 4.3.10): counts at each checkpoint, the new tests, the damaged-cursor
# messages, the pool WITHOUT its postMessage guard, stability under load, the demo.
# Run from the repo root. Durations are removed so two runs can be compared.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd acme-orders || exit 1
POOL=server/src/workers/price-pool.mts
CT=server/test/cursor.test.mts
PT=server/test/price-pool-frame.test.mts
SAVE=$(mktemp -d)
cp "$POOL" "$SAVE/pool.mts"
restore() {
  cp "$SAVE/pool.mts" "$POOL"
  [ -f "$SAVE/cursor.off" ] && mv "$SAVE/cursor.off" "$CT"
  [ -f "$SAVE/frame.off" ] && mv "$SAVE/frame.off" "$PT"
  rm -rf "$SAVE"
}
trap restore EXIT
clean() { sed -E 's/ \([0-9.]+ms\)//; /^ℹ (duration_ms|suites|cancelled|skipped|todo)/d'; }
counts() { grep -E '^ℹ (tests|pass|fail) '; }

echo '== npm run typecheck'
timeout 300 npm run typecheck >/dev/null 2>&1
echo "exit $?"

echo '== baseline: both new test files moved away, npm test'
mv "$CT" "$SAVE/cursor.off"; mv "$PT" "$SAVE/frame.off"
timeout 300 npm test 2>&1 | counts
echo '== after the cursor tests, npm test'
mv "$SAVE/cursor.off" "$CT"
timeout 300 npm test 2>&1 | counts
mv "$SAVE/frame.off" "$PT"

echo '== the six new tests'
timeout 120 node --test "$CT" "$PT" 2>&1 | clean | grep -E '^(✔|✖)|^ℹ (tests|pass|fail)'

echo '== the four checks: which message each damaged cursor gets'
cat > "$SAVE/msgs.mts" <<'JS'
import { decodeCursor, encodeCursor } from "/CODEC";
const good = encodeCursor({ createdAtMs: 1_766_188_800_000, id: "ord_\u00e9\u20ac" });
const v2 = Buffer.from(good, "base64url"); v2.writeUInt8(2, 0);
const bad = Buffer.from(encodeCursor({ createdAtMs: 1, id: "ab" }), "base64url");
bad.writeUInt8(0xff, 10);
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const alt: string = [...alphabet].map((c) => good.slice(0, -1) + c)
  .find((t) => t !== good && Buffer.from(t, "base64url").equals(Buffer.from(good, "base64url")));
const cases: [string, string][] = [
  ["empty", ""], ["!!!!", "!!!!"], ["plus =", `${good}=`],
  ["other spelling", alt], ["cut by 2", good.slice(0, -2)], ["plus AAAA", `${good}AAAA`], ["AAAA", "AAAA"],
  ["600 chars", "A".repeat(600)], ["version 2", v2.toString("base64url")],
  ["bad UTF-8", bad.toString("base64url")],
];
for (const [name, text] of cases) {
  try { decodeCursor(text); console.log(name, "-> accepted"); }
  catch (e) { console.log(name, "->", (e as Error).message); }
}
JS
sed -i "s#/CODEC#$PWD/server/src/codec/cursor.mts#" "$SAVE/msgs.mts"
timeout 60 node "$SAVE/msgs.mts"

echo '== the guard: one script, three runs (guarded, unguarded, unguarded + handler)'
cat > "$SAVE/guard.mts" <<'JS'
import { setTimeout as sleep } from "node:timers/promises";
import { encodeOrders, toFrame } from "/CODEC";
import { createPricePool } from "/POOL";
if (process.env.HANDLE === "1") {
  process.on("uncaughtException", (e) => console.log("uncaughtException:", e.name));
}
const policy = { currency: "EUR", promotions: [], shippingMinor: 500, freeShippingFromMinor: 5000 };
const pool = createPricePool({ policy, size: 1 });
const frame = () => toFrame(encodeOrders([{ id: "a", currency: "EUR", lines: [] }]));
const slab = Buffer.from("hello").buffer; // a pooled buffer's ArrayBuffer: the whole slab
const settle = (name, job) => Promise.race([
  job.then((t) => `${name}: resolved, ${t.length} total`, (e) => `${name}: rejected, ${e.message}`),
  sleep(2000).then(() => `${name}: still pending after 2 s`),
]);
// One worker: the first job is in flight, the other two wait in the queue.
const all = await Promise.all([
  settle("first", pool.runFrame(frame())),
  settle("slab", pool.runFrame(slab)),
  settle("third", pool.runFrame(frame())),
]);
console.log(all.join("\n"));
console.log(`stats busy ${pool.stats().busy}, queued ${pool.stats().queued}`);
await pool.close();
JS
sed -i "s#/CODEC#$PWD/server/src/codec/order-frame.mts#; s#/POOL#$PWD/$POOL#" "$SAVE/guard.mts"
echo '-- guarded'
timeout 60 node "$SAVE/guard.mts" 2>&1 | head -8
perl -0pi -e 's/        try \{\n(          slot\.worker\.postMessage\(job\.request, transfer\);)\n        \} catch \(cause\) \{.*?\n        \}\n/$1\n/s' "$POOL"
echo "catch blocks left in dispatch: $(grep -c 'catch (cause)' "$POOL")"
echo '-- unguarded'
timeout 60 node "$SAVE/guard.mts" > "$SAVE/out.txt" 2> "$SAVE/err.txt"
echo "exit $?"
head -3 "$SAVE/out.txt"
grep -m2 -E 'DataCloneError|Error:' "$SAVE/err.txt"
echo '-- unguarded, with an uncaughtException handler'
HANDLE=1 timeout 60 node "$SAVE/guard.mts" 2>&1 | head -8
echo "exit ${PIPESTATUS[0]}"
cp "$SAVE/pool.mts" "$POOL"

echo '== npm test (all files)'
timeout 300 npm test 2>&1 | counts
echo '== node --test server/test/'
timeout 300 node --test server/test/ 2>&1 | counts

echo '== stability: both new files, 18 runs, 6 at a time'
one() { timeout 120 node --test "$CT" "$PT" >/dev/null 2>&1 && echo pass || echo FAIL; }
export -f one; export CT PT
seq 18 | xargs -P 6 -I{} bash -c one | sort | uniq -c

echo '== the demo'
timeout 180 node server/bin/frame-demo.mts
