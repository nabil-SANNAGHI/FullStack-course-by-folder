import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Only /products/** with no query string may enter the optimizer (Section 3.9.7).
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  outputFileTracingExcludes: {
    "/*": ["./test/**/*", "./scripts/**/*", "./package-lock.json"],
  },
};

export default config;
