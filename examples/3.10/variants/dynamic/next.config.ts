// file: examples/3.10/variants/dynamic/next.config.ts
import type { NextConfig } from "next";

// Variant: no Cache Components and no partial prefetching.
const config: NextConfig = {
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
};

export default config;
