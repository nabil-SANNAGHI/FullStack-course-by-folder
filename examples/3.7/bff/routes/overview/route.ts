// file: examples/3.7/bff/routes/overview/route.ts
import { getSession } from "@/src/session";
import { getCatalog } from "@/src/catalog";
import { fetchPrices, fetchStock } from "@/src/upstream";

export async function GET(): Promise<Response> {
  // A Route Handler is public: the check belongs here (Section 3.7.2).
  if ((await getSession()) === null) return new Response(null, { status: 401 });
  const key = process.env.UPSTREAM_KEY; // read on the server, never sent on
  const [catalog, prices, stock] = await Promise.all([
    getCatalog(),
    fetchPrices(key),
    fetchStock(key),
  ]);
  return Response.json({
    products: catalog.map((p) => ({
      name: p.name,
      price: ((prices[p.sku] ?? p.priceCents) / 100).toFixed(2),
      inStock: (stock[p.sku] ?? 0) > 0,
    })),
  });
}
