// file: examples/3.9/meta-app/variants/page-og.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProduct } from "@/src/products";

type Props = { params: Promise<{ sku: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sku } = await params;
  const product = getProduct(sku);
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: `Buy ${product.name} for ${product.priceCents} cents.`,
    openGraph: {
      title: product.name,
      description: `Buy ${product.name} for ${product.priceCents} cents.`,
      type: "website",
    },
  };
}

export default async function SkuPage({ params }: Props) {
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
