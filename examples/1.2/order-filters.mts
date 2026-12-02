// file: examples/1.2/order-filters.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitPriceMinor: number; // integer minor units (cents)
  readonly backordered: boolean;
}

const lines: readonly Line[] = [
  { sku: "MUG", quantity: 2, unitPriceMinor: 1250, backordered: false },
  { sku: "TEAPOT", quantity: 1, unitPriceMinor: 5400, backordered: true },
  { sku: "KETTLE", quantity: 1, unitPriceMinor: 8900, backordered: false },
];

const lineTotal = (line: Line): number => line.quantity * line.unitPriceMinor;
// a predicate: answers true or false
const isBackordered = (line: Line): boolean => line.backordered;

function costsAtLeast(minMinor: number): (line: Line) => boolean {
  return (line) => lineTotal(line) >= minMinor; // a new predicate per threshold
}

function sumOf(selected: readonly Line[]): number {
  // reduce(fn, initial): fn gets the accumulator (the running result, starting
  // at initial) and one element, and returns the next accumulator
  return selected.reduce((sum, line) => sum + lineTotal(line), 0);
}

// map returns a new array of the callback's results (Section 1.1.3)
const skus = (selected: readonly Line[]): string[] => selected.map((l) => l.sku);

// filter keeps the elements for which the predicate (callback) returns true
console.log("backordered:", skus(lines.filter(isBackordered)));
console.log("50.00 or more:", skus(lines.filter(costsAtLeast(5000))));
console.log("total:", sumOf(lines));
// forEach calls the callback on each element and returns nothing
lines.forEach((line) => console.log(line.sku, lineTotal(line)));
