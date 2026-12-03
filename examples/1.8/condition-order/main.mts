// file: examples/1.8/condition-order/main.mts
// "default" is listed first, and the first matching condition wins.
import { createRequire } from "node:module";
import { builtFor } from "condition-order";

const require = createRequire(import.meta.url);
const required: unknown = require("condition-order");

console.log("import gets:", builtFor);
console.log("require gets:", required);
