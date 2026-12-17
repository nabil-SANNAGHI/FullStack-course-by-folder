// file: examples/3.10/variants/dynamic/getCatalog.ts
import { listProducts, type Product } from "../products/listProducts";

// Variant: the same read without "use cache" (it needs Cache Components).
export async function getCatalog(): Promise<Product[]> {
  return listProducts();
}
