// file: examples/3.10/variants/attribution/next.config.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  experimental: { webVitalsAttribution: ["LCP", "CLS", "INP"] },
};

export default config;
