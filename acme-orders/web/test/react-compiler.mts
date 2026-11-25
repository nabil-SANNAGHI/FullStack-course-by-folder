// file: acme-orders/web/test/react-compiler.mts
// A copy of examples/2.10/react-compiler.mts (Section 2.10.5), not an import: the
// project does not depend on the book's examples. `npm run test:compiled` loads it, so
// every .tsx file under test runs compiled by React Compiler, as Vite builds it.
import { transformSync } from "@babel/core";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith(".tsx") || url.includes("/node_modules/")) {
      return nextLoad(url, context);
    }
    const filename = fileURLToPath(url);
    const result = transformSync(readFileSync(filename, "utf8"), {
      filename,
      configFile: false, // ignore any babel.config.* file: only these plugins run
      babelrc: false,
      plugins: [
        "babel-plugin-react-compiler", // must run first (react.dev)
        ["@babel/plugin-transform-typescript", { isTSX: true }],
        ["@babel/plugin-transform-react-jsx", { runtime: "automatic" }],
      ],
    });
    if (result?.code == null) throw new Error(`Babel returned no code for ${url}`);
    return { format: "module", source: result.code, shortCircuit: true };
  },
});
