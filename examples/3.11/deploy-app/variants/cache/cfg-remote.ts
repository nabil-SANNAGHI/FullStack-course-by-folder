// file: examples/3.11/deploy-app/variants/cache/cfg-remote.ts
import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  cacheHandlers: {
    remote: path.join(import.meta.dirname, "variants/cache/file-handler.cjs"),
  },
};

export default config;
