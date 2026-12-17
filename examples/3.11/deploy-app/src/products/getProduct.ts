import { listProducts, type Product } from "./listProducts";

export function getProduct(sku: string): Product | undefined {
  return listProducts().find((product) => product.sku === sku);
}
