#!/usr/bin/env bash
# file: examples/4.4/probe-lab-b.sh
# Lab B (Section 4.4.11): typecheck, the eleven new tests, npm test, node --test
# server/test/, and the real deepest queue the pricing sink saw. Run from the repo root.
# Durations are removed so two runs can be compared.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
node -v
cd acme-orders || exit 1
TMP=server/bin/.probe-queue.mts
trap 'rm -f "$TMP"' EXIT
clean() {
  sed -E 's/ \([0-9.]+ms\)//; /^ℹ (duration_ms|suites|cancelled|skipped|todo)/d'
}
counts() { grep -E '^ℹ (tests|pass|fail) '; }

echo '== npm run typecheck'
timeout 300 npm run typecheck >/dev/null 2>&1
echo "exit $?"

echo '== the eleven new tests'
timeout 120 node --test server/test/frame-stream.test.mts \
  server/test/price-stream.test.mts 2>&1 | clean \
  | grep -E '^(✔|✖)|^ℹ (tests|pass|fail)'

echo '== npm test'
timeout 300 npm test 2>&1 | counts
echo '== node --test server/test/'
timeout 300 node --test server/test/ 2>&1 | counts

echo '== queue depth: stream against a loop of 50 runFrame calls'
cat > "$TMP" <<'TS'
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { sku } from "acme-orders";
import type { PricingPolicy } from "acme-orders";
import { encodeOrders, toFrame } from "../src/codec/order-frame.mts";
import type { FrameOrder } from "../src/codec/order-frame.mts";
import { createPricePool } from "../src/workers/price-pool.mts";
import { priceStream } from "../src/stream/price-stream.mts";
const policy: PricingPolicy = {
  currency: "EUR", promotions: [], shippingMinor: 500, freeShippingFromMinor: 5000,
};
const order = (i: number): FrameOrder => ({
  id: `o${i}`, currency: "EUR",
  lines: [{ sku: sku("MUG"), quantity: (i % 5) + 1, unitPriceMinor: 1250 }],
});
const orders = (n: number) => Array.from({ length: n }, (_, i) => order(i));
const pool = createPricePool({ policy, size: 2 });
try {
  let deepest = 0;
  let busyMax = 0;
  const sink = new Writable({
    objectMode: true,
    write(_i, _e, done) {
      deepest = Math.max(deepest, pool.stats().queued);
      busyMax = Math.max(busyMax, pool.stats().busy);
      done();
    },
  });
  await pipeline(Readable.from(orders(2_000)), priceStream(pool, 100), sink);
  console.log("stream: deepest queued", deepest, "most busy", busyMax);
  const answers: Promise<Float64Array>[] = [];
  for (let i = 0; i < 50; i++) {
    answers.push(pool.runFrame(toFrame(encodeOrders(orders(10)))));
  }
  const s = pool.stats();
  console.log("loop: size", s.size, "busy", s.busy, "queued", s.queued);
  await Promise.all(answers);
} finally {
  await pool.close();
}
TS
for round in 1 2 3; do timeout 60 node "$TMP"; done
