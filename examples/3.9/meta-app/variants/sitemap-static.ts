// file: examples/3.9/meta-app/variants/sitemap-static.ts
import type { MetadataRoute } from "next";
import { publishedSkus } from "@/src/published";

const origin = "https://shop.example.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const products = publishedSkus().map((sku) => ({ url: `${origin}/catalog/${sku}` }));
  return [{ url: `${origin}/catalog`, changeFrequency: "daily" }, ...products];
}
