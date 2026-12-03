// file: examples/1.8/dual/inspect.mts
// Which file does each module system get, and what does the module really export?
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
console.log("import  ->", import.meta.resolve("dual-demo")); // resolves, loads nothing
console.log("require ->", require.resolve("dual-demo")); // a path, not a URL
console.log("exports:", Object.keys(await import("dual-demo")));
