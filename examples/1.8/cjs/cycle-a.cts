// file: examples/1.8/cjs/cycle-a.cts
exports.a = "A-early"; // already in module.exports when cycle-b.cts runs
const b: unknown = require("./cycle-b.cts");
exports.a = "A";

const bValue = typeof b === "object" && b !== null && "b" in b ? b.b : undefined;
console.log("a sees b.b:", bValue);
