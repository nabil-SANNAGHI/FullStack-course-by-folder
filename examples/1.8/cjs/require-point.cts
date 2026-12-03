// file: examples/1.8/cjs/require-point.cts
// require() returns the "module.exports" export itself, not the namespace object.
const point: unknown = require("./point.mts");
const { distance }: { distance?: unknown } = require("./point.mts");

console.log(point, distance); // the named export is hidden from require()
