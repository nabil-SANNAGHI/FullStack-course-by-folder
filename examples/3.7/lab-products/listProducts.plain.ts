// file: examples/3.7/lab-products/listProducts.plain.ts
// The variant for run 2 of probe-lab.sh: the Section 3.6 module, a plain array.
export type Product = {
  sku: string;
  name: string;
  priceCents: number;
};

const products: Product[] = [
  { sku: "tea-01", name: "Green tea", priceCents: 450 },
  { sku: "tea-02", name: "Black tea", priceCents: 520 },
  { sku: "cup-02", name: "Ceramic cup", priceCents: 1200 },
];

export function listProducts(): Product[] {
  return [...products];
}

// One synchronous check-and-push, so two publishes of one SKU cannot both succeed.
export function addProduct(product: Product): boolean {
  if (products.some((existing) => existing.sku === product.sku)) return false;
  products.push(product);
  return true;
}
