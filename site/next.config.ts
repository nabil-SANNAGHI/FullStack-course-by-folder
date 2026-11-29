import type { NextConfig } from "next";
import path from "node:path";

// SITE_BASE_PATH: set when the site is served from a sub-path, for example
// "/FullStack-course-by-folder" on GitHub Pages. Empty for a domain root.
const basePath = process.env.SITE_BASE_PATH ?? "";

const config: NextConfig = {
  // Every page is generated at build time into out/; no server is needed.
  output: "export",
  // /book/2.1/ -> out/book/2.1/index.html. Without it, "2.1" would look like a
  // file extension to some static hosts.
  trailingSlash: true,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // The repository root has its own package-lock.json; the app root is this folder.
  turbopack: { root: path.resolve(process.cwd()) },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default config;
