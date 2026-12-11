// file: examples/3.7/bff/pages/selffetch/page.tsx
import { Suspense } from "react";
import { headers } from "next/headers";
import type { Product } from "@/src/store";

async function Products() {
  const host = (await headers()).get("host");
  const res = await fetch(`http://${host}/api/products`);
  const products = (await res.json()) as Product[];
  return <p>self-fetch: {products.length} products</p>;
}

export default function SelfFetch() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Products />
    </Suspense>
  );
}
