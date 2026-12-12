// file: examples/3.9/meta-app/variants/robots.ts
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/backoffice", "/staff", "/api"] },
    sitemap: "https://shop.example.com/sitemap.xml",
  };
}
