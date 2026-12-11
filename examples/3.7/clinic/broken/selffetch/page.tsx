// file: examples/3.7/clinic/broken/selffetch/page.tsx
import type { Product } from "@/src/store";

export default async function SelfFetch() {
  const res = await fetch("http://localhost:3181/api/live");
  const products = (await res.json()) as Product[];
  return <p>self-fetch: {products.length} products</p>;
}
