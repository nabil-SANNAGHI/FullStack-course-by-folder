// file: examples/1.10/broken/let-literal.mts
let status = "draft"; // inferred as string
status = 5; // a number is not a string
console.log(status);
