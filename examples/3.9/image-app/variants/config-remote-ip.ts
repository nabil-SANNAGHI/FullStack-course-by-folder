// file: examples/3.9/image-app/variants/config-remote-ip.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: import.meta.dirname },
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1", port: "3387", pathname: "/**" },
    ],
    dangerouslyAllowLocalIP: true,
  },
};

export default config;
