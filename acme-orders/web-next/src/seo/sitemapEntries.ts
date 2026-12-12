import type { MetadataRoute } from "next";
import type { Product } from "../products/listProducts";
import { SITE_URL } from "./site";

// The public catalog and one entry per product; guarded paths are never listed.
export function sitemapEntries(products: Product[]): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/catalog`, changeFrequency: "daily" },
    ...products.map((product) => ({ url: `${SITE_URL}/catalog/${product.sku}` })),
  ];
}

// Advice to polite crawlers, not protection (Section 3.8.9).
export const robotsRules: MetadataRoute.Robots = {
  rules: { userAgent: "*", allow: "/", disallow: ["/backoffice", "/staff", "/api"] },
  sitemap: `${SITE_URL}/sitemap.xml`,
};
