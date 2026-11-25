// file: acme-orders/web/vite.config.ts
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// React Compiler through Babel (Section 2.10.6). `vite build --mode profiling` swaps in
// React's profiling build, so the DevTools Profiler can time a production bundle.
export default defineConfig(({ mode }) => ({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    alias:
      mode === "profiling"
        ? [{ find: "react-dom/client", replacement: "react-dom/profiling" }]
        : [],
  },
}));
