import type { MetadataRoute } from "next";
import { robotsRules } from "../src/seo/sitemapEntries";

export default function robots(): MetadataRoute.Robots {
  return robotsRules;
}
