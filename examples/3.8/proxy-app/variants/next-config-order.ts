// file: examples/3.8/proxy-app/variants/next-config-order.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: import.meta.dirname },
  async redirects() {
    return [{ source: "/go", destination: "/catalog", permanent: false }];
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: "/b4", destination: "/catalog" }],
      afterFiles: [{ source: "/af", destination: "/catalog" }],
      fallback: [],
    };
  },
};

export default config;
