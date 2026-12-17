import type { Metadata } from "next";
import type { Product } from "../products/listProducts";

// Pure: no params, no fetch, so a unit test can call it (Section 3.9.2).
export function productMetadata(product: Product | undefined): Metadata {
  if (product === undefined) return { title: "Not found" };
  const description = `Buy ${product.name} for ${product.priceCents} cents.`;
  return {
    title: product.name,
    description,
    // Relative: resolved against metadataBase in the root layout (Section 3.9.4).
    alternates: { canonical: `/catalog/${product.sku}` },
    openGraph: { title: product.name, description, siteName: "Acme Orders" },
  };
}

// JSON.stringify leaves "<" alone, so "</script>" in a name would end the tag.
export function jsonLdString(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function productJsonLd(product: Product): string {
  return jsonLdString({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
  });
}
