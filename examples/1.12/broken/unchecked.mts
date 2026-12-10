// file: examples/1.12/broken/unchecked.mts
// Section 1.12.2: with noUncheckedIndexedAccess a read through an index may be missing.
const skus: string[] = ["MUG", "PEN"];
const sku: string = skus[0];
console.log(sku);
