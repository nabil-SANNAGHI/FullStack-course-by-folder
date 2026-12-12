// file: examples/3.9/image-app/variants/config-local.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: import.meta.dirname },
  images: {
    localPatterns: [{ pathname: "/products/**", search: "" }],
    qualities: [60, 75],
  },
};

export default config;
