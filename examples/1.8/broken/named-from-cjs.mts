// file: examples/1.8/broken/named-from-cjs.mts
// Mistake: a named import that Node.js cannot find in a CommonJS module.
import { makeOrder } from "./make-order.cts";

console.log(makeOrder("A-1"));
