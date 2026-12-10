// file: acme-orders/vite.core.config.mts
// Builds the core (src/index.mts) into dist/core/ for consumers that cannot run
// TypeScript: `npm run build:core`. Type-checked by `npm run typecheck`.
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist/core", // where the files go, inside acme-orders/
    target: "node26", // Node.js 26 runs `await using` itself: nothing is lowered
    minify: false, // consumers minify their own apps; stack traces stay readable
    sourcemap: true, // index.js.map and export-csv.js.map (Section 1.8.7)
    lib: {
      entry: "src/index.mts",
      formats: ["es"],
      fileName: "index", // dist/core/index.js
    },
    // Options passed on to Rolldown, Vite's bundler. "[name].js" names a chunk after
    // its module, with no content hash: no browser caches a library's files.
    // `external` leaves "zod" as an import (Section 1.12.9): it is in `dependencies`,
    // so a consumer installs it, and two copies would break `instanceof ZodError`.
    rolldownOptions: {
      external: ["zod"],
      output: { chunkFileNames: "[name].js" },
    },
  },
});
