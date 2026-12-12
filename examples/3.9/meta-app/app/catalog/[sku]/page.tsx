// file: examples/3.9/meta-app/variants/page-plain.tsx
import { notFound } from "next/navigation";
import { getProduct } from "@/src/products";

export default async function SkuPage({
  params,
}: {
  params: Promise<{ sku: string }>;
}) {
  const { sku } = await params;
  const product = getProduct(sku);
  if (!product) notFound();
  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.priceCents} cents</p>
    </main>
  );
}
