import { notFound } from "next/navigation";
import { getProduct } from "../../../../src/products/getProduct";
import { AddToCartButton } from "../../../../src/ui/AddToCartButton";

export default async function ProductPage({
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
      <p>{`${product.priceCents} cents`}</p>
      <AddToCartButton sku={product.sku} />
    </main>
  );
}
