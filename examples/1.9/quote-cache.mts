// file: examples/1.9/quote-cache.mts
import { queryObjects } from "node:v8";

class Quote {
  readonly orderId: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
  constructor(orderId: string, totalMinor: number) {
    this.orderId = orderId;
    this.totalMinor = totalMinor;
  }
}

// A module-level Map: a module binding is a root, so every entry stays reachable.
const quotes = new Map<string, Quote>();

function quote(orderId: string): Quote {
  const cached = quotes.get(orderId);
  if (cached !== undefined) return cached;
  const fresh = new Quote(orderId, 1_250);
  quotes.set(orderId, fresh); // never deleted
  return fresh;
}

for (let request = 0; request < 10_000; request += 1) {
  quote(`A-${request}`); // every request prices a new order
}

console.log("cache size:", quotes.size);
// queryObjects(Class, { format: "count" }) runs a full collection, then counts the
// live objects whose prototype chain contains Class.prototype.
console.log("live Quote objects:", queryObjects(Quote, { format: "count" }));
