// file: acme-orders/src/perf/bench-pricing.mts
// A repeatable benchmark of the price-list cache and a memory check of TotalCache.
// Run it with `npm run bench`, which adds --expose-gc. Repeatable: fixed workloads (no
// Math.random), warm-up, medians, gc() before sampling. It prints counts and booleans;
// `npm run bench -- --times` adds the medians, which vary by machine and run.
// Files in src/perf/ are run, never imported, and are not part of npm test.
import { LruCache } from "#lib/lru-cache.mts";
import type { PriceList } from "#lib/lru-cache.mts";
import { orderId, sku, tenantId } from "../domain/ids.mts";
import { Order } from "../orders/order.mts";
import { createPricer } from "../orders/pricing.mts";
import { TotalCache } from "../orders/total-cache.mts";

if (typeof globalThis.gc !== "function") throw new Error("run with node --expose-gc");

const SKUS = 1_000;
const CAPACITY = 3;

// The slow path: builds one tenant's price list (a stand-in for a database read).
let loads = 0;
function loadPriceList(tenant: string): PriceList {
  loads += 1;
  const prices = new Map<string, number>();
  const base = tenant.length * 100; // integer minor units (Section 1.4.5)
  for (let i = 0; i < SKUS; i += 1) prices.set(`SKU-${i}`, base + (i % 97));
  return prices;
}

// Skewed: tenants t1 and t2 get 99 of every 100 lookups; every hundredth goes to t3,
// t4 or t5 in turn. Cyclic: capacity + 1 tenants in a loop, so every lookup misses
// (LRU's worst case, Section 1.9.3).
const skewed: string[] = [];
const cyclic: string[] = [];
for (let i = 0; i < 2_000; i += 1) {
  skewed.push(i % 100 === 99 ? `t${3 + (Math.floor(i / 100) % 3)}` : `t${1 + (i % 2)}`);
  cyclic.push(`t${1 + (i % (CAPACITY + 1))}`);
}

// Each lookup reads one price, so no compiler can skip the work; returns the sum.
type ListFor = (tenant: string) => PriceList;
function priceAll(tenants: readonly string[], list: ListFor): number {
  let sum = 0;
  tenants.forEach((tenant, i) => {
    sum += list(tenant).get(`SKU-${i % SKUS}`) ?? 0;
  });
  return sum;
}

function report(name: string, tenants: readonly string[]): void {
  loads = 0;
  const cache = new LruCache<string, PriceList>(CAPACITY);
  priceAll(tenants, (tenant) => cache.getOrLoad(tenant, loadPriceList));
  const distinct = new Set(tenants).size;
  console.log(`${name}: ${tenants.length} lookups, ${distinct} tenants,`,
    `capacity ${CAPACITY}, loads ${loads}`);
  console.log(`${name} stats:`, JSON.stringify(cache.stats()));
}
report("skewed", skewed);
report("cyclic", cyclic);

// The harness of Section 1.9.6, copied: lab code never imports examples/.
let sink = 0;
function measure(run: () => number, warmup: number, samples: number): number {
  for (let i = 0; i < warmup; i += 1) sink += run();
  globalThis.gc?.(); // defined: checked at the top
  const times: number[] = [];
  for (let i = 0; i < samples; i += 1) {
    const start = performance.now();
    sink += run();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)] ?? 0; // the median
}

const uncachedMs = measure(() => priceAll(skewed, loadPriceList), 3, 9);
const cachedMs = measure(() => {
  // a cold cache per run: loads included
  const cache = new LruCache<string, PriceList>(CAPACITY);
  return priceAll(skewed, (tenant) => cache.getOrLoad(tenant, loadPriceList));
}, 3, 9);
console.log("skewed, cached at least 10x faster:", uncachedMs >= 10 * cachedMs);
if (process.argv.includes("--times")) {
  console.log(`uncached: ${uncachedMs.toFixed(3)} ms, cached: ${cachedMs.toFixed(3)} ms,`,
    `sink: ${sink}`);
}

// Memory: quote 1,000 placed orders, then drop them; the cache stays alive.
const totals = new TotalCache(createPricer(
  { currency: "EUR", promotions: [], shippingMinor: 0, freeShippingFromMinor: 0 },
  { now: () => 0, log: () => {} },
));
function quoteOrders(): WeakRef<Order>[] {
  const probes: WeakRef<Order>[] = [];
  for (let i = 0; i < 1_000; i += 1) {
    const order = new Order(orderId(`A-${i}`), tenantId("t1"), "EUR");
    order.addLine({ sku: sku(`SKU-${i % SKUS}`), quantity: 1, unitPriceMinor: 100 });
    order.place();
    totals.quoteFor(order);
    if (i % 100 === 0) probes.push(new WeakRef(order)); // 10 probes
  }
  return probes;
}
const probes = quoteOrders();
// One macrotask first: a WeakRef keeps its target until the job ends (Section 1.9.4).
await new Promise((resolve) => setTimeout(resolve, 0));
globalThis.gc();
console.log("quotes computed:", totals.computed);
console.log("orders collected:", probes.every((probe) => probe.deref() === undefined));
