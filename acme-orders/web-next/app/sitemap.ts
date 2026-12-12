import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listProducts } from "../src/products/listProducts";
import { sitemapEntries } from "../src/seo/sitemapEntries";

// Dynamic: products can be published at runtime (Section 3.6.11), so the list is read
// per request, not frozen at build time (Section 3.9.5).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return sitemapEntries(listProducts());
}
