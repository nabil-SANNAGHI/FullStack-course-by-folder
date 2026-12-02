// file: examples/1.4/broken/coercion-ops.mts
const qty: string = new URLSearchParams("qty=2").get("qty") ?? "";
console.log(qty == 2);
console.log(qty === 2);
console.log(qty * 2);
console.log([] + {});
console.log(qty + 1); // compiles: string + number is concatenation
