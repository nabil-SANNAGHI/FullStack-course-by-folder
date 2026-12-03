// file: examples/1.8/clinic-commonjs-habits.mts
// Mistake: CommonJS habits in an ES module. tsc is silent, because @types/node
// declares __dirname and require for every file.
console.log("reading rates from", __dirname);
const rates: unknown = require("./tax-rates.json");

console.log(rates);
