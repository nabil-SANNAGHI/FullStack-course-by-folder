// file: examples/3.7/bff/src/store.plain.ts
export type Product = { sku: string; name: string; priceCents: number };

type State = { products: Product[]; carts: Map<string, number> };

// A plain module-level object: every separate copy of this module has its own state.
const state: State = {
  products: [
    { sku: "tea-01", name: "Green tea", priceCents: 450 },
    { sku: "cup-02", name: "Ceramic cup", priceCents: 1200 },
  ],
  carts: new Map(),
};

export function listProducts(): Product[] {
  return [...state.products];
}

export function addLine(tenant: string, user: string, quantity: number): void {
  const key = `${tenant}/${user}`;
  state.carts.set(key, (state.carts.get(key) ?? 0) + quantity);
}

export function countItems(tenant: string, user: string): number {
  return state.carts.get(`${tenant}/${user}`) ?? 0;
}
