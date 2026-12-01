// file: examples/1.1/values.mts
let n = 1;
let m = n; // copies the number 1
m++;
console.log(n, m);

const order = { id: "A-1001", total: 100 };
const alias = order; // copies the reference: one object, two bindings
alias.total = 200;
console.log(order.total, alias === order);

const a = { id: "A-1" };
const b = { id: "A-1" };
console.log(a === b);
