// file: acme-orders/server/bin/price-demo.mts
// Usage: node server/bin/price-demo.mts [workers] [orders] [batch] [serial]
import { availableParallelism } from "node:os";
import { setTimeout as sleep } from "node:timers/promises";
import { createPricer, sku } from "acme-orders";
import type { PricedLine, PricingPolicy } from "acme-orders";
import { startLoopProbe } from "../src/loop-probe.mts";
import { createPricePool } from "../src/workers/price-pool.mts";

const workers = Number(process.argv[2] ?? availableParallelism());
const count = Number(process.argv[3] ?? "400000");
const BATCH = Number(process.argv[4] ?? "5000");
const serial = process.argv[5] === "serial"; // await each batch before the next
const SLICE = 2_500;

const policy: PricingPolicy = {
  currency: "EUR",
  promotions: [],
  shippingMinor: 500,
  freeShippingFromMinor: 5000,
};
const orders: PricedLine[][] = Array.from({ length: count }, (_, i) => [
  { sku: sku("MUG"), quantity: (i % 5) + 1, unitPriceMinor: 1250 },
]);
const price = createPricer(policy, { now: () => 0, log: () => {} });

function priceRange(from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i += 1) sum += price(orders[i] ?? []).total.amountMinor;
  return sum;
}

const probe = startLoopProbe(10);
const pool = createPricePool({ policy, size: workers });
await pool.run(orders.slice(0, 10)); // warm-up: the workers exist before we measure
console.log(`cores ${availableParallelism()}, workers ${workers}, orders ${count}`);

async function measure(label: string, work: () => Promise<number>): Promise<void> {
  await sleep(30); // sleep first: the reset trap (Section 4.1.8)
  probe.report(); // close the previous window
  await sleep(30);
  const t0 = performance.now();
  const sum = await work();
  const ms = Math.round(performance.now() - t0);
  await sleep(10);
  console.log(`${label} (${ms} ms) sum ${sum}`, JSON.stringify(probe.report()));
}

await measure("in place", async () => priceRange(0, count));

await measure("sliced", async () => {
  let sum = 0;
  for (let from = 0; from < count; from += SLICE) {
    sum += priceRange(from, Math.min(from + SLICE, count));
    await new Promise<void>((done) => setImmediate(done));
  }
  return sum;
});

await measure(`pool of ${workers}`, async () => {
  const jobs: Promise<Float64Array>[] = [];
  let sum = 0;
  for (let from = 0; from < count; from += BATCH) {
    const job = pool.run(orders.slice(from, from + BATCH));
    if (serial) for (const t of await job) sum += t;
    else jobs.push(job);
  }
  for (const totals of await Promise.all(jobs)) for (const t of totals) sum += t;
  return sum;
});

console.log("stats", JSON.stringify(pool.stats()));
await pool.close();
probe.stop();
