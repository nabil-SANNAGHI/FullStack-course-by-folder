// file: examples/1.8/catalog/main.mts
import * as catalog from "./index.mts";
import { discounted, formatPrice, products } from "./index.mts";
import type { Product } from "./index.mts"; // erased: loads nothing at run time

function priceLine(product: Product, percent: number): string {
  const price = formatPrice(discounted(product.priceCents, percent));
  return `${product.name.padEnd(4)} ${price} (-${percent}%)`;
}

for (const product of products) console.log(priceLine(product, 15));
console.log(Object.keys(catalog)); // the public API
console.log("roundToCents" in catalog); // the private helper is unreachable
