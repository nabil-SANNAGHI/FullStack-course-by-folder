// file: examples/3.11/deploy-app/variants/instances/cfg-nogz.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  compress: false, // nginx compresses instead (shipped compress.md)
};

export default config;
