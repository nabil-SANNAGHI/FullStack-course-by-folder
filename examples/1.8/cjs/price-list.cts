// file: examples/1.8/cjs/price-list.cts
// CommonJS (.cts is always CommonJS): no import/export. Whatever is in module.exports
// when the body ends is what require() returns. Prices are integer cents (Section 1.4.5).
console.log("price-list: evaluating");

const PRICES: Record<string, number> = { MUG: 1250, TEE: 2000 };

function priceOf(sku: string): number | undefined {
  return PRICES[sku];
}

module.exports = { PRICES, priceOf };
