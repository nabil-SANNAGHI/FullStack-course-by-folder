// file: examples/3.6/clinic-app/app/store.ts
// One in-memory store for every clinic route, kept on globalThis so the route
// handlers and the actions see the same object.
export type Store = {
  price: number;
  orders: string[];
  seen: Map<string, string>;
  charges: number[];
  products: string[];
};

const g = globalThis as { __clinic?: Store };

export function fresh(): Store {
  return {
    price: 0,
    orders: [],
    seen: new Map(),
    charges: [],
    products: ["mug-01", "pen-02"],
  };
}

export const store: Store = (g.__clinic ??= fresh());

export function reset(): void {
  Object.assign(store, fresh());
}

export const PRICES: Record<string, number> = { "mug-01": 1200, "pen-02": 250 };

export const delay = (ms: number) => new Promise((done) => setTimeout(done, ms));
