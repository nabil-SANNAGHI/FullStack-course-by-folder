// file: examples/1.1/quiz/q1-aliases.mts
const line = { sku: "MUG", qty: 1 };
const alias = line;
const copy = { ...line };
let qty = line.qty;

alias.qty = 3;
copy.qty += 1;
qty = 10;

console.log(line.qty, copy.qty, qty);
console.log(line === alias, line === copy);
