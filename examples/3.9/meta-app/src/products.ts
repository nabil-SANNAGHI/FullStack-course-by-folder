// file: examples/3.9/meta-app/src/products.ts
export type Product = { sku: string; name: string; priceCents: number };

const products: Product[] = [
  { sku: "tea-01", name: "Green tea", priceCents: 450 },
  { sku: "tea-02", name: "Black tea", priceCents: 520 },
  { sku: "cup-02", name: "Ceramic cup", priceCents: 1200 },
];

export function getProduct(sku: string): Product | undefined {
  return products.find((product) => product.sku === sku);
}
