// file: examples/3.7/exercises/ex-bff.mts
// Starter for the exercise "Challenge: aggregate without leaking" (Section 3.7.13).
export type RawProduct = {
  sku: string;
  name: string;
  priceCents: number;
  costCents: number;
  supplier: string;
  debug: { authorization: string };
};
export type RawStock = { sku: string; qty: number; warehouse: string };

export type Upstream = {
  products(key: string): Promise<RawProduct[]>;
  stock(key: string): Promise<RawStock[]>;
};

export type Item = { name: string; price: string; inStock: boolean };
export type Overview = { products: Item[] };

export class UpstreamError extends Error {}

// Bug: the raw rows go to the browser, and an upstream failure is passed on as it is.
// Return { products: [{ name, price: "4.50", inStock }] } and nothing else.
export async function overview(upstream: Upstream, key: string): Promise<Overview> {
  const products = await upstream.products(key);
  const stock = await upstream.stock(key);
  void stock;
  return { products } as unknown as Overview;
}
