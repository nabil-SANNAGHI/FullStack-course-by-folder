// file: examples/1.8/split/vite.config.mts
// Vite reads this file when you run `npx vite build examples/1.8/split`.
import { defineConfig } from "vite"; // returns its argument; adds type checking

export default defineConfig({
  build: {
    lib: {
      entry: "main.mts", // the entry module: where the bundler starts
      formats: ["es"], // write ES modules (import/export), nothing else
      fileName: "main", // the entry's output file: dist/main.js
    },
    target: "node26", // the oldest runtime the output must run on
    minify: false, // keep the output readable
  },
});
