// file: examples/3.11/deploy-app/variants/cache/cfg-k1.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  cacheMaxMemorySize: 1024,
};

export default config;
