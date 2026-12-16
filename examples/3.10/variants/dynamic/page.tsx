// file: examples/3.10/variants/dynamic/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProduct } from "../../../../src/products/getProduct";
import { getAvailability } from "../../../../src/products/getAvailability";
import { productJsonLd, productMetadata } from "../../../../src/seo/productMetadata";
import { getLocale } from "../../../../src/i18n/getLocale";
import { t } from "../../../../src/i18n/messages";
import { ProductImage } from "../../../../src/ui/ProductImage";

type Props = { params: Promise<{ sku: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sku } = await params;
  return productMetadata(getProduct(sku));
}

// Variant: no <Suspense>; the page waits for the locale and the stock lookup.
export default async function SkuPage({ params }: Props) {
  const { sku } = await params;
  const product = getProduct(sku);
  if (!product) notFound();
  const locale = await getLocale();
  const status = await getAvailability(sku);
  const label = t(locale, status === "in stock" ? "inStock" : "madeToOrder");
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productJsonLd(product) }}
      />
      <h1>{product.name}</h1>
      <ProductImage sku={sku} name={product.name} hero />
      <p>
        {t(locale, "price")}: {product.priceCents} cents
      </p>
      <p data-availability="ready">{label}</p>
    </main>
  );
}
