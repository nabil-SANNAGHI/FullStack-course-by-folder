// file: examples/1.8/top-level-using/vite.config.mts
// lowering/'s config: node26 keeps `using` syntax, so nothing is lowered.
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: { entry: "main.mts", formats: ["es"], fileName: "main" },
    target: "node26",
    minify: false,
  },
});
