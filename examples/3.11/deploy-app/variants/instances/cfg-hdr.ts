// file: examples/3.11/deploy-app/variants/instances/cfg-hdr.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  compress: false, // nginx compresses instead (shipped compress.md)
  async headers() {
    return [
      {
        source: "/api/ticks",
        headers: [{ key: "X-Accel-Buffering", value: "no" }],
      },
    ];
  },
};

export default config;
