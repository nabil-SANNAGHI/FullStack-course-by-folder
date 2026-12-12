import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProduct } from "../../../../src/products/getProduct";
import { getAvailability } from "../../../../src/products/getAvailability";
import { productJsonLd, productMetadata } from "../../../../src/seo/productMetadata";

type Props = { params: Promise<{ sku: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sku } = await params;
  return productMetadata(await getProduct(sku));
}

async function Availability({ sku }: { sku: string }) {
  const status = await getAvailability(sku);
  return <p data-availability="ready">{status}</p>;
}

export default async function SkuPage({ params }: Props) {
  const { sku } = await params;
  const product = await getProduct(sku);
  if (!product) notFound();
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productJsonLd(product) }}
      />
      <h1>{product.name}</h1>
      <p>{product.priceCents} cents</p>
      <Suspense fallback={<p data-availability="loading">Checking...</p>}>
        <Availability sku={sku} />
      </Suspense>
    </main>
  );
}
