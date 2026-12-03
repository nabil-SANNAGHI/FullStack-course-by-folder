// file: examples/1.8/cjs/use-price-list.cts
// require() types as any in TypeScript, so annotate unknown and check before use.
const first: unknown = require("./price-list.cts"); // runs the body, returns exports
const second: unknown = require("./price-list.cts"); // cached: the body does not rerun

if (typeof first === "object" && first !== null && "priceOf" in first) {
  if (typeof first.priceOf === "function") console.log("MUG:", first.priceOf("MUG"));
}
console.log("same object:", first === second);
// The module wrapper's five parameters exist in every CommonJS file:
console.log(typeof exports, typeof require, typeof module, typeof __filename,
  typeof __dirname);
