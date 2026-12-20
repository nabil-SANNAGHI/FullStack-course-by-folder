// file: acme-orders/server/bin/loop-demo.mts
// Usage: node server/bin/loop-demo.mts [sliceSize] [immediate|sleep0]
import { setTimeout as sleep } from "node:timers/promises";
import { createPricer, sku } from "acme-orders";
import { startLoopProbe } from "../src/loop-probe.mts";

const QUOTES = 100_000;
const sliceSize = Number(process.argv[2] ?? "2500");
const yieldWith = process.argv[3] ?? "immediate";

const price = createPricer(
  { currency: "EUR", promotions: [], shippingMinor: 500, freeShippingFromMinor: 5000 },
  { now: () => 0, log: () => {} },
);
const lines = [{ sku: sku("MUG"), quantity: 3, unitPriceMinor: 1250 }];

function quotes(count: number): void {
  for (let i = 0; i < count; i++) price(lines);
}

const yieldLoop = (): Promise<void> =>
  yieldWith === "sleep0" ? sleep(0) : new Promise((done) => setImmediate(done));

const probe = startLoopProbe(10);
console.log("idle   ", JSON.stringify((await sleep(200), probe.report())));

await sleep(30); // sleep first: the reset trap (Section 4.1.8)
const t0 = performance.now();
quotes(QUOTES);
const blockedMs = Math.round(performance.now() - t0);
await sleep(10);
console.log(`blocked (${blockedMs} ms)`, JSON.stringify(probe.report()));

await sleep(30);
const t1 = performance.now();
for (let done = 0; done < QUOTES; done += sliceSize) {
  quotes(Math.min(sliceSize, QUOTES - done));
  await yieldLoop();
}
const slicedMs = Math.round(performance.now() - t1);
await sleep(10);
console.log(`sliced (${slicedMs} ms)`, JSON.stringify(probe.report()));
probe.stop();
