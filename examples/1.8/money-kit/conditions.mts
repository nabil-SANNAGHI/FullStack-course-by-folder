// file: examples/1.8/money-kit/conditions.mts
// One specifier, two files: "exports" conditions pick one per module system.
import { createRequire } from "node:module";
import { builtFor } from "money-kit/legacy";

const require = createRequire(import.meta.url); // a CommonJS require (Section 1.8.5)
const required: unknown = require("money-kit/legacy");

console.log("import gets:", builtFor);
console.log("require gets:", required);
