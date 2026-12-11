// file: examples/3.7/bff/src/store.shared.ts
export type Product = { sku: string; name: string; priceCents: number };

type State = { products: Product[]; carts: Map<string, number> };

// One copy per server process: the first bundle to load this file creates the state
// on globalThis, every other bundle finds it there (??= assigns only when missing).
const root = globalThis as typeof globalThis & { __bffState?: State };
root.__bffState ??= {
  products: [
    { sku: "tea-01", name: "Green tea", priceCents: 450 },
    { sku: "cup-02", name: "Ceramic cup", priceCents: 1200 },
  ],
  carts: new Map(),
};
const state: State = root.__bffState;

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
