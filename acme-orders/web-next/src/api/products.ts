import type { Product } from "../products/listProducts";

// What a client sees; adding a field to Product later does not leak it by accident.
export type ProductDto = { sku: string; name: string; priceCents: number };

export type ApiError = { error: { code: string; message: string } };

export type Reply<T> = { status: number; body: T | ApiError };

function toDto(product: Product): ProductDto {
  return { sku: product.sku, name: product.name, priceCents: product.priceCents };
}

export function listBody(catalog: Product[]): { products: ProductDto[] } {
  return { products: catalog.map(toDto) };
}

export function productReply(
  catalog: Product[],
  sku: string,
  tenant: string,
): Reply<{ product: ProductDto; tenant: string }> {
  const found = catalog.find((product) => product.sku === sku);
  if (found === undefined) {
    const message = `No product with SKU ${sku}.`;
    return { status: 404, body: { error: { code: "not_found", message } } };
  }
  return { status: 200, body: { product: toDto(found), tenant } };
}
