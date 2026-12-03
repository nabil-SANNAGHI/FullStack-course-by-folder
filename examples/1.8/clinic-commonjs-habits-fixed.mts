// file: examples/1.8/clinic-commonjs-habits-fixed.mts
// Fix: ESM's own tools. createRequire is only for a package that is CommonJS-only.
import { createRequire } from "node:module";
import rates from "./tax-rates.json" with { type: "json" };

console.log("reading rates from", import.meta.dirname);
console.log(rates);

const require = createRequire(import.meta.url); // a require bound to this file
const legacy: unknown = require("./cjs/price-list.cts");
console.log(typeof legacy === "object" && legacy !== null && "PRICES" in legacy);
