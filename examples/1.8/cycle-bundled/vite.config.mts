// file: examples/1.8/cycle-bundled/vite.config.mts
// Bundles Section 1.8.3's cycle/ unchanged, to compare the bundle with the source.
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: { entry: "../cycle/main.mts", formats: ["es"], fileName: "main" },
    target: "node26",
    minify: false,
  },
});
