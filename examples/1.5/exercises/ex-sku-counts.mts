// Starter for the exercise "Guided: SKU counts" (Section 1.5.9). Copy this file to
// examples/1.5/solutions/ex-sku-counts.mts and fix it there.

// Bug: a plain object used as a dictionary already "has" keys it inherits from
// Object.prototype, such as constructor, and "__proto__" is not a normal key
// (Section 1.5.3)
function countSkus(skus: readonly string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const sku of skus) {
    counts[sku] = (counts[sku] ?? 0) + 1; // ?? gives 0 only for a missing key
  }
  return counts;
}

const scanned = ["MUG", "constructor", "MUG", "__proto__"];
const counts = countSkus(scanned);
console.log(counts);
console.log("SKUs counted:", Object.keys(counts).length, "of 3");
