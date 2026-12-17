// file: examples/3.11/deploy-app/variants/instances/cfg-ids.ts
import type { NextConfig } from "next";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/products/**", search: "" }] },
  turbopack: { root: import.meta.dirname },
  // null makes Next.js fall back to its random build ID.
  generateBuildId: () => process.env.GIT_SHA ?? null,
  deploymentId: process.env.DEPLOYMENT_ID,
};

export default config;
