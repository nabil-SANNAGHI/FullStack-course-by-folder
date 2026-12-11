// file: examples/3.7/clinic/pages/direct/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";
import { listProducts } from "@/src/store";

async function Products() {
  await connection();
  return <p>{`direct call: ${listProducts().length} products`}</p>;
}

export default function Direct() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Products />
    </Suspense>
  );
}
