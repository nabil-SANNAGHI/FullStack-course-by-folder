// file: examples/1.12/configs/strict-index/index.mts
// Section 1.12.12: compiles under strict; --noUncheckedIndexedAccess makes it TS2322.
const skus: string[] = [];
const first: string = skus[0];
console.log(first);
