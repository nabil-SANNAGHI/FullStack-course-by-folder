// file: examples/3.11/exercises/ex-headers/next.config.ts
// Starter: four security headers. Add Permissions-Policy (camera, microphone and
// geolocation off) through headers(); ex-headers.test.mts checks the list.
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Only /products/** with no query string may enter the optimizer (Section 3.9.7).
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;
