// file: examples/1.8/catalog/index.mts
// The catalog's public API: importers outside the folder use only this file
// (the lab's src/index.mts does the same, Section 1.8.8).
export { discounted, products } from "./prices.mts"; // re-export, no local binding
export type { Product } from "./prices.mts"; // type-only: erased before run time
export { formatCents as formatPrice } from "./format.mts"; // re-export, renamed
