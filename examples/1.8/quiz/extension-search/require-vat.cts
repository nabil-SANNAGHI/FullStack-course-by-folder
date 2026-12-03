// file: examples/1.8/quiz/extension-search/require-vat.cts
// CommonJS: require() tries the name as written, then adds .js, .json and .node.
const vat: unknown = require("./vat");

console.log("require found:", vat);
