import type { MetadataRoute } from "next";
import { getBook } from "@/lib/content";

export const dynamic = "force-static";

// Absolute URLs need the public address: set SITE_URL (and SITE_BASE_PATH) to deploy.
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const base = `${origin}${process.env.SITE_BASE_PATH ?? ""}`;
  const book = getBook();
  return [
    { url: `${base}/` },
    { url: `${base}/glossary/` },
    ...[...book.chapters.values()].map((c) => ({ url: `${base}${c.href}` })),
    ...book.sections.map((s) => ({ url: `${base}${s.href}` })),
  ];
}
