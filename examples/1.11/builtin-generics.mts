// file: examples/1.11/builtin-generics.mts
function reveal(_value: unknown): void {}

const stock = new Map([["pen", 40]]); // K and V are inferred from the entries
const promise = Promise.resolve(1);
const owners = new WeakMap<object, string>(); // nothing to infer from: written out
const empty = new Map(); // nothing to infer from, nothing written

function* counter(): Generator<number, string, boolean> {
  yield 1;
  return "done";
}

reveal(stock);
reveal(promise);
reveal(owners);
reveal(empty);
reveal(counter());
console.log(stock.get("pen"), owners.has({}), empty.size, counter().next().value);
