// file: examples/3.7/get-caching/src/store.ts
export type Product = { sku: string; name: string; priceCents: number };

type Shared = { products: Product[] };

// One copy per server process, kept on globalThis because the route handlers and the
// Server Action are bundled separately and a plain module would be copied (Section 3.7.8).
const shared = globalThis as typeof globalThis & { __getCaching?: Shared };
shared.__getCaching ??= {
  products: [
    { sku: "tea-01", name: "Green tea", priceCents: 450 },
    { sku: "cup-02", name: "Ceramic cup", priceCents: 1200 },
  ],
};
const state: Shared = shared.__getCaching;

export function listProducts(): Product[] {
  return [...state.products];
}

export function addProduct(product: Product): void {
  state.products.push(product);
}
