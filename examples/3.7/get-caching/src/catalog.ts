// file: examples/3.7/get-caching/src/catalog.ts
import { cacheLife, cacheTag } from "next/cache";
import { listProducts, type Product } from "./store";

// The tagged cached read of Section 3.6.11: a write calls updateTag("products").
export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");
  return listProducts();
}
