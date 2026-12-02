// file: examples/1.3/quiz/q4-shallow-freeze.mts
const order = { id: "A-1001", line: { sku: "MUG", qty: 1 } };
Object.freeze(order);

try {
  order.id = "A-1002";
} catch (error) {
  console.log(String(error));
}
order.line.qty = 2;

const copy = { ...order };
copy.id = "A-1003";
copy.line.qty = 3;
console.log(order.id, order.line.qty, Object.isFrozen(copy));
