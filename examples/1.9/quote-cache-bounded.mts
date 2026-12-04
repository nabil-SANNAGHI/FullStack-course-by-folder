// file: examples/1.9/quote-cache-bounded.mts
import { LruCache } from "./lru.mts";

const totals = new LruCache(1_000); // at most 1,000 quotes, whatever the traffic

function quoteTotal(orderId: string): number {
  const cached = totals.get(orderId);
  if (cached !== undefined) return cached;
  const totalMinor = 1_250; // stands in for real pricing work
  totals.set(orderId, totalMinor);
  return totalMinor;
}

// 10,000 requests: three in four go to 750 regular orders ("R-..."),
// every fourth prices a one-off order ("N-...") never seen again.
for (let request = 0; request < 10_000; request += 1) {
  quoteTotal(request % 4 === 0 ? `N-${request}` : `R-${request % 750}`);
}

console.log("cache size:", totals.size);
console.log("stats:", totals.stats());
