// file: examples/1.8/exercises/ex-shake/vite.config.mts
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: { entry: "main.mts", formats: ["es"], fileName: "main" },
    target: "node26",
    minify: false,
  },
});
