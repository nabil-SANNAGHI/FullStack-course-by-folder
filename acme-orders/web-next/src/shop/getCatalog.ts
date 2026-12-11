import { cacheLife, cacheTag } from "next/cache";
import { listProducts, type Product } from "../products/listProducts";

// The cached catalog read. The tag lets a write invalidate it (Section 3.6.11).
export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");
  return listProducts();
}
