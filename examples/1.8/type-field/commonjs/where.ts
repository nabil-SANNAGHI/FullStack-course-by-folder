// file: examples/1.8/type-field/commonjs/where.ts
// The same code in both folders; the nearest package.json "type" decides.
console.log(typeof module === "undefined" ? "ES module" : "CommonJS");
