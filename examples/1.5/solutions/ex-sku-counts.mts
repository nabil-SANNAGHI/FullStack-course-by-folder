// file: examples/1.5/solutions/ex-sku-counts.mts
// Solution to "Guided: SKU counts" (Section 1.5.9), from the starter
// examples/1.5/exercises/ex-sku-counts.mts. This module only exports; the demo is in
// ex-sku-counts-demo.mts.

// A Map starts empty: no inherited keys, and "__proto__" is an ordinary key
export function countSkus(skus: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const sku of skus) {
    counts.set(sku, (counts.get(sku) ?? 0) + 1); // get is undefined for a new SKU
  }
  return counts;
}

// [sku, count] pairs, highest count first, then by SKU
export function skusByCount(skus: readonly string[]): [string, number][] {
  return [...countSkus(skus)].toSorted(
    ([skuA, a], [skuB, b]) => b - a || skuA.localeCompare(skuB),
  );
}
