import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: false,
  turbopack: { root: import.meta.dirname },
};

export default config;
