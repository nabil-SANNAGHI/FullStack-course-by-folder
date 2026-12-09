// file: examples/1.10/broken/let-literal.mts
let status = "draft"; // inferred as string
status = 5; // TS2322: a value whose type does not fit the variable
console.log(status);
