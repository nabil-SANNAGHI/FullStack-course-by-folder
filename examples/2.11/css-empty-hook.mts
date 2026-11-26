// file: examples/2.11/css-empty-hook.mts
// The Chapter 2.7 rule on its own: every `.css` import loads as an empty module.
import { registerHooks } from "node:module";

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
    return nextLoad(url, context);
  },
});
