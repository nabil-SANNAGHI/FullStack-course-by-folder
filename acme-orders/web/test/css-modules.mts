// file: acme-orders/web/test/css-modules.mts
// A copy of examples/2.11/css-modules-hook.mts (Section 2.11.6), not an import. The
// test scripts load it with `--import`, before any app module: a `.module.css` file
// becomes `{ name: "name", ... }`, so tests see `button`, not a scoped name, and any
// other `.css` file becomes an empty module (Section 2.7.8). A regex, not a CSS parser.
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
