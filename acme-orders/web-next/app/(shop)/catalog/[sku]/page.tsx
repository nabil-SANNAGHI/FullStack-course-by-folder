import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProduct } from "../../../../src/products/getProduct";
import { getAvailability } from "../../../../src/products/getAvailability";

async function Availability({ sku }: { sku: string }) {
  const status = await getAvailability(sku);
  return <p data-availability="ready">{status}</p>;
}

export default async function SkuPage({
  params,
}: {
  params: Promise<{ sku: string }>;
}) {
  const { sku } = await params;
  const product = await getProduct(sku);
  if (!product) notFound();
  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.priceCents} cents</p>
      <Suspense fallback={<p data-availability="loading">Checking...</p>}>
        <Availability sku={sku} />
      </Suspense>
    </main>
  );
}
