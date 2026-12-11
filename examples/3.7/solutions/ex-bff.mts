// file: examples/3.7/solutions/ex-bff.mts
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

export async function overview(upstream: Upstream, key: string): Promise<Overview> {
  let products: RawProduct[];
  let stock: RawStock[];
  try {
    // Both calls start before either result is awaited.
    [products, stock] = await Promise.all([upstream.products(key), upstream.stock(key)]);
  } catch (error) {
    // The original message may carry the key: log it here, send a fixed one.
    console.error("upstream failure", error);
    throw new UpstreamError("An upstream service failed.");
  }
  const qtyBySku = new Map(stock.map((row) => [row.sku, row.qty]));
  return {
    products: products.map((p) => ({
      name: p.name,
      price: (p.priceCents / 100).toFixed(2),
      inStock: (qtyBySku.get(p.sku) ?? 0) > 0,
    })),
  };
}
