// file: examples/1.9/exercises/ex-shape-deopt/main.mts
// A discounted line is built first and totalled last; a hot loop of plain lines runs
// in between. See what V8 does to lineTotal with:
// node --trace-opt --trace-deopt examples/1.9/exercises/ex-shape-deopt/main.mts \
//   | grep "JSFunction lineTotal" \
//   | grep -oE "optimization to [A-Z_]+|reason: [a-z ]+" | sort -u
import { buildLine, lineTotal } from "./lines.mts";

const special = { sku: "PEN", quantity: 2, unitMinor: 5, discountMinor: 3 };
const discounted = buildLine(special);
let sum = 0;
for (let i = 0; i < 300_000; i += 1) {
  const row = { sku: `S-${i}`, quantity: 2, unitMinor: 5, discountMinor: 0 };
  sum += lineTotal(buildLine(row));
}
sum += lineTotal(discounted);
console.log("sum:", sum);
