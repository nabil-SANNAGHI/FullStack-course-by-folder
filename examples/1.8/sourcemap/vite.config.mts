// file: examples/1.8/sourcemap/vite.config.mts
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: { entry: "main.mts", formats: ["es"], fileName: "main" },
    target: "node26",
    minify: false,
    sourcemap: true, // write dist/main.js.map and a "//# sourceMappingURL=" comment
  },
});
