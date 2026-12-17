import type { NextConfig } from "next";
import { securityHeaders } from "./src/security/headers.ts";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Only /products/** with no query string may enter the optimizer (Section 3.9.7).
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  async headers() {
    const isDev = process.env.NODE_ENV === "development";
    return [{ source: "/:path*", headers: securityHeaders(isDev) }];
  },
};

export default config;
