// file: examples/1.8/cjs/cycle-b.cts
// cycle-a.cts is still running: require() returns its unfinished module.exports.
const a: unknown = require("./cycle-a.cts");

const aValue = typeof a === "object" && a !== null && "a" in a ? a.a : undefined;
console.log("b sees a.a:", aValue);
exports.b = "B";
