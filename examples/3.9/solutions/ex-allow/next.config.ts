// file: examples/3.9/solutions/ex-allow/next.config.ts
// Solution of the exercise "Challenge: a second image folder" (Section 3.9.13).
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: import.meta.dirname },
  images: {
    localPatterns: [
      { pathname: "/products/**", search: "" },
      { pathname: "/banners/**", search: "" },
    ],
    qualities: [75, 90],
  },
};

export default config;
