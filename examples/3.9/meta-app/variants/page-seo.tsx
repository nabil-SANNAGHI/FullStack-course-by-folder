// file: examples/3.9/meta-app/variants/page-seo.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { jsonLdString } from "@/src/jsonLd";
import { getProduct } from "@/src/products";

type Props = { params: Promise<{ sku: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sku } = await params;
  const product = getProduct(sku);
  if (!product) return { title: "Not found" };
  return { title: product.name, alternates: { canonical: `/catalog/${sku}` } };
}

export default async function SkuPage({ params }: Props) {
  const { sku } = await params;
  const product = getProduct(sku);
  if (!product) notFound();
  const jsonLd = { "@context": "https://schema.org", "@type": "Product",
    name: product.name };
  return (
    <main>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <h1>{product.name}</h1>
    </main>
  );
}
