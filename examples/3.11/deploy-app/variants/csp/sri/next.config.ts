import type { NextConfig } from "next";

const policy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { sri: { algorithm: "sha256" } },
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  async headers() {
    const headers = [{ key: "Content-Security-Policy", value: policy }];
    return [{ source: "/:path*", headers }];
  },
};

export default config;
