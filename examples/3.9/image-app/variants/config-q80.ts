// file: examples/3.9/image-app/variants/config-q80.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: import.meta.dirname },
  images: {
    localPatterns: [{ pathname: "/products/**", search: "" }],
    qualities: [75, 80],
  },
};

export default config;
