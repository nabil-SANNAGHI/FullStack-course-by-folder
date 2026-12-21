#!/usr/bin/env bash
# file: examples/4.4/probe-lab-a.sh
# Lab A (Section 4.4.10): typecheck, the six new tests, npm test,
# node --test server/test/, the stalled-writer counts, and the demo (memory against
# stream). Run from the repo root.
# Durations are removed so two runs can be compared.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
node -v
cd acme-orders || exit 1
TMP=server/bin/.probe-stalled.mts
trap 'rm -f "$TMP"' EXIT
clean() {
  sed -E 's/ \([0-9.]+ms\)//; /^ℹ (duration_ms|suites|cancelled|skipped|todo)/d'
}
counts() { grep -E '^ℹ (tests|pass|fail) '; }

echo '== npm run typecheck'
timeout 300 npm run typecheck >/dev/null 2>&1
echo "exit $?"

echo '== the six new tests'
timeout 120 node --test server/test/export-orders.test.mts 2>&1 | clean \
  | grep -E '^(✔|✖)|^ℹ (tests|pass|fail)'

echo '== npm test'
timeout 300 npm test 2>&1 | counts
echo '== node --test server/test/'
timeout 300 node --test server/test/ 2>&1 | counts

echo '== stalled writer: orders pulled from the source'
cat > "$TMP" <<'TS'
import { Writable } from "node:stream";
import { Order, orderId, sku, tenantId } from "acme-orders";
import { exportOrders } from "../src/export/export-orders.mts";
let pulled = 0;
function* source(): Generator<Order> {
  for (let i = 0; i < 100_000; i++) {
    pulled++;
    const order = new Order(orderId(`A-${i}`), tenantId("t1"), "EUR");
    order.addLine({ sku: sku("PEN"), quantity: 1, unitPriceMinor: 100 });
    yield order;
  }
}
const turns = async (n: number) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r));
};
let writes = 0;
let firstWrite: () => void = () => {};
const written = new Promise<void>((resolve) => (firstWrite = resolve));
const stalled = new Writable({
  highWaterMark: 1,
  write: () => {
    writes++;
    firstWrite();
  },
});
const controller = new AbortController();
const done = exportOrders(source(), stalled, {
  batchSize: 10,
  signal: controller.signal,
});
done.catch((e: Error) => console.log("rejected:", e.name));
await written;
await turns(100);
console.log("after first write + 100 turns: pulled", pulled, "writes", writes);
await turns(100);
console.log("100 turns later: pulled", pulled, "writes", writes);
controller.abort();
await done.catch(() => undefined);
console.log("stalled.destroyed", stalled.destroyed);
TS
timeout 60 node "$TMP"

echo '== the demo (env -u NODE_OPTIONS), two rounds'
for round in 1 2; do
  for mode in memory stream; do
    timeout 180 env -u NODE_OPTIONS node server/bin/export-demo.mts $mode
  done
done
