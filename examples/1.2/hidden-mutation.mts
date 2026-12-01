// file: examples/1.2/hidden-mutation.mts
interface Line {
  readonly sku: string;
}

// compare(a, b) returns a negative number to put a first, a positive one for b
const bySku = (a: Line, b: Line): number => (a.sku < b.sku ? -1 : 1);

function sortedSkus(lines: Line[]): string[] {
  // sort(compare) reorders the array in place and returns that same array
  return lines.sort(bySku).map((line) => line.sku);
}

function sortedSkusCopy(lines: readonly Line[]): string[] {
  return [...lines].sort(bySku).map((line) => line.sku); // sorts a shallow copy
}

const cart: Line[] = [{ sku: "B" }, { sku: "A" }];
console.log(sortedSkus(cart), "caller's first:", cart[0]?.sku);

const cart2: Line[] = [{ sku: "B" }, { sku: "A" }];
console.log(sortedSkusCopy(cart2), "caller's first:", cart2[0]?.sku);
