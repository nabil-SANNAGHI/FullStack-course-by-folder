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
    // its module, with no content hash: no browser caches a library's files. Chapter
    // 1.12 may add `external` here (modules left as imports, not bundled).
    rolldownOptions: { output: { chunkFileNames: "[name].js" } },
  },
});
