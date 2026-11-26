// file: examples/2.11/build-css-modules.mts
import { build } from "vite";

// Vite's JavaScript API: the same build as `vite build`, run in memory.
const result = await build({
  root: "examples/2.11/css-modules",
  configFile: false, // no vite.config file: Vite's defaults
  logLevel: "silent",
  build: { write: false }, // return the files instead of writing dist/
});
if (!("output" in result)) throw new Error("expected one build output");
for (const file of result.output) {
  if (file.type === "asset" && file.fileName.endsWith(".css")) {
    console.log(`${file.fileName}:\n${String(file.source).trim()}`);
  } else if (file.type === "chunk") {
    // The minified JS holds the class map as an object literal; print only that.
    console.log(`${file.fileName}:\n${file.code.match(/\{badge:[^}]*\}/)?.[0]}`);
  }
}
