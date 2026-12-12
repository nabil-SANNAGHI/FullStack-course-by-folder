// file: examples/3.9/image-app/variants/config-avif.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: import.meta.dirname },
  images: { formats: ["image/avif", "image/webp"] },
};

export default config;
