// file: examples/1.10/non-null-crash.mts
const orders = new Map([["o-1", { total: 40 }]]);

try {
  console.log(orders.get("o-2")!.total); // `!` silences the compiler, not the Map
} catch (error) {
  console.log(String(error));
}

const order = orders.get("o-2"); // the fix: narrow, then use
console.log(order === undefined ? "no such order" : order.total);
