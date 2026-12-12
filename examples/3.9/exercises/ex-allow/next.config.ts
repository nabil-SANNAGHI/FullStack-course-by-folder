// file: examples/3.9/exercises/ex-allow/next.config.ts
// Starter for the exercise "Challenge: a second image folder" (Section 3.9.13).
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: import.meta.dirname },
  images: {
    localPatterns: [{ pathname: "/products/**", search: "" }],
  },
};

export default config;
