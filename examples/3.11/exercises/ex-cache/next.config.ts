// file: examples/3.11/exercises/ex-cache/next.config.ts
// Used for the starter and the solution: run-all.sh copies it to next.config.ts of
// deploy-app and handler.cjs beside it as ex-cache-handler.cjs.
import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  cacheHandlers: {
    default: path.join(import.meta.dirname, "ex-cache-handler.cjs"),
  },
};

export default config;
