// file: examples/1.4/broken/coercion-ops.mts
const qty: string = new URLSearchParams("qty=2").get("qty") ?? "";
console.log(qty == 2);
console.log(qty === 2);
console.log(qty * 2);
console.log([] + {}); // tsc types an empty [] as never[] here (Chapter 1.10)
console.log(qty + 1); // compiles: string + number is concatenation
