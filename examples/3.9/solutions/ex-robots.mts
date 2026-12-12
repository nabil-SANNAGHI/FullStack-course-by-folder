// file: examples/3.9/solutions/ex-robots.mts
// Solution of the exercise "Guided: more robots rules" (Section 3.9.13).
export type Robots = {
  rules: { userAgent: string; allow: string; disallow: string[] };
  sitemap?: string;
};

// siteUrl is the public origin; it may or may not end with a slash.
export function robotsRules(siteUrl: string): Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/backoffice", "/staff", "/api"],
    },
    sitemap: `${siteUrl.replace(/\/+$/, "")}/sitemap.xml`,
  };
}
