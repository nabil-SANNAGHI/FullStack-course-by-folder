// file: examples/1.5/array-methods.mts
interface OrderLine {
  readonly sku: string;
  readonly qty: number;
  readonly priceMinor: number; // integer cents (Section 1.4.5)
}

const lines: readonly OrderLine[] = [
  { sku: "MUG", qty: 2, priceMinor: 1200 },
  { sku: "PEN", qty: 10, priceMinor: 150 },
  { sku: "CAP", qty: 1, priceMinor: 2500 },
  { sku: "MUG", qty: 1, priceMinor: 1200 },
  { sku: "BAG", qty: 1, priceMinor: 4000 },
];

// each callback receives (item, index, array); these use only the item
const amounts = lines.map((line) => line.qty * line.priceMinor); // transform each item
console.log(amounts);
console.log(lines.filter((line) => line.qty > 1).length); // keep matches in a new array
// combine: (running value, item) => next running value; 0 is the initial value
console.log(lines.reduce((sum, line) => sum + line.qty * line.priceMinor, 0));

// search: find gives the first match (findLast the last) or undefined; ?. reads safely
const firstMug = lines.find((line) => line.sku === "MUG");
const lastMug = lines.findLast((line) => line.sku === "MUG");
console.log(firstMug?.qty, lastMug?.qty, lines.findIndex((line) => line.sku === "HAT"));

let checked = 0; // counts callback calls to show where some stops
const anyBulk = lines.some((line) => {
  checked += 1;
  return line.qty >= 10;
});
console.log(anyBulk, checked, lines.every((line) => line.priceMinor > 0));
console.log(amounts.includes(2500)); // compares with SameValueZero (Section 1.4.3)

console.log([["MUG"], ["PEN", "CAP"]].flat()); // removes one level of nesting
console.log(lines.flatMap((line) => (line.qty > 1 ? [line.sku] : []))); // Section 1.4.8
// an array-like object has length and numbered keys; _ names an unused parameter
console.log(Array.from({ length: 3 }, (_, index) => index * 2));
// forEach runs the callback for its effect and returns undefined; no break
const result = lines.forEach((line, index) => {
  if (index === 0) console.log(`first line: ${line.sku}`);
});
console.log(result);
