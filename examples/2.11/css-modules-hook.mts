// file: examples/2.11/css-modules-hook.mts
// Test stand-in for Vite's CSS handling, loaded with `node --import` BEFORE the app's
// modules. A `.module.css` file becomes `export default { name: "name", ... }`: every
// class keeps its own name, so tests see `badge`, not `_badge_1c3bw_2`. Any other `.css`
// file becomes an empty module (Section 2.7.8). Not a CSS parser: a regex finds `.name`.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const CLASS_SELECTOR = /\.(-?[_a-zA-Z][\w-]*)/g; // ".badge", ".is-open"; not "0.5rem"

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".module.css")) {
      const css = readFileSync(new URL(url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      const names = new Set(Array.from(css.matchAll(CLASS_SELECTOR), (m) => m[1]));
      const map = Object.fromEntries(Array.from(names, (name) => [name, name]));
      const source = `export default ${JSON.stringify(map)};`;
      return { format: "module", source, shortCircuit: true };
    }
    if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
    return nextLoad(url, context);
  },
});
