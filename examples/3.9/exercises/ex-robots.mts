// file: examples/3.9/exercises/ex-robots.mts
// Starter for the exercise "Guided: more robots rules" (Section 3.9.13).
export type Robots = {
  rules: { userAgent: string; allow: string; disallow: string[] };
  sitemap?: string;
};

// siteUrl is the public origin; it may or may not end with a slash.
export function robotsRules(siteUrl: string): Robots {
  void siteUrl;
  return { rules: { userAgent: "*", allow: "/", disallow: ["/backoffice"] } };
}
