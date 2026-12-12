// file: examples/3.9/meta-app/variants/sitemap-dynamic.ts
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { publishedSkus } from "@/src/published";

const origin = "https://shop.example.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const products = publishedSkus().map((sku) => ({ url: `${origin}/catalog/${sku}` }));
  return [{ url: `${origin}/catalog`, changeFrequency: "daily" }, ...products];
}
