import type { Metadata } from "next";
import { Suspense } from "react";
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

// Reads the request (locale), so it lives inside the <Suspense> below.
async function Details({ sku, cents }: { sku: string; cents: number }) {
  const locale = await getLocale();
  const status = await getAvailability(sku);
  const label = t(locale, status === "in stock" ? "inStock" : "madeToOrder");
  return (
    <>
      <p>
        {t(locale, "price")}: {cents} cents
      </p>
      <p data-availability="ready">{label}</p>
    </>
  );
}

export default async function SkuPage({ params }: Props) {
  const { sku } = await params;
  const product = getProduct(sku);
  if (!product) notFound();
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productJsonLd(product) }}
      />
      <h1>{product.name}</h1>
      <ProductImage sku={sku} name={product.name} hero />
      <Suspense
        fallback={
          <>
            <p>&nbsp;</p>
            <p>&nbsp;</p>
            <p>&nbsp;</p>
            <p data-availability="loading">Checking...</p>
          </>
        }
      >
        <Details sku={sku} cents={product.priceCents} />
      </Suspense>
    </main>
  );
}
