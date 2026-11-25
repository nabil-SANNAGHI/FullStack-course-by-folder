// file: examples/2.10/react-compiler.mts
// Runs .tsx files compiled by React Compiler, without a bundler:
//   node --import ./examples/2.10/react-compiler.mts examples/2.10/x.tsx
// Every .tsx file outside node_modules goes through Babel; .ts files keep Node's own
// type stripping.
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
