// file: examples/3.7/bff/broken/selffetch/page.tsx
import type { Product } from "@/src/store";

export default async function SelfFetch() {
  const res = await fetch("http://localhost:3178/api/products");
  const products = (await res.json()) as Product[];
  return <p>self-fetch: {products.length} products</p>;
}
