import { notFound } from "next/navigation";

const PRODUCTS: Record<string, { name: string; priceCents: number }> = {
  "tea-01": { name: "Green tea", priceCents: 450 },
  "cup-02": { name: "Ceramic cup", priceCents: 1200 },
};

export default async function ProductPage({
  params,
}: {
  params: Promise<{ sku: string }>;
}) {
  const { sku } = await params;
  const product = PRODUCTS[sku];
  if (!product) notFound();
  return (
    <article>
      <h1>{product.name}</h1>
      <p>{product.priceCents} cents</p>
    </article>
  );
}
