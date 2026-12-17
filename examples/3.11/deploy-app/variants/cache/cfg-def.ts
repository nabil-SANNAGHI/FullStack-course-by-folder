// file: examples/3.11/deploy-app/variants/cache/cfg-def.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  cacheMaxMemorySize: 50 * 1024 * 1024,
};

export default config;
