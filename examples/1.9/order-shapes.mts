// file: examples/1.9/order-shapes.mts
interface ImportRow {
  readonly id: string;
  readonly totalMinor: number;
  readonly note: string; // "" when the CSV column is empty
}

interface Order {
  id: string;
  totalMinor: number;
  note?: string; // ?: the property may be missing
}

interface FullOrder {
  readonly id: string;
  readonly totalMinor: number;
  readonly note: string | undefined; // always present, sometimes undefined
}

// Version 1: the note is added only when there is one, so two shapes exist.
function importOrder(row: ImportRow): Order {
  const order: Order = { id: row.id, totalMinor: row.totalMinor };
  if (row.note !== "") order.note = row.note;
  return order;
}

// Version 2: one object literal writes every property, so one shape exists.
function makeOrder(row: ImportRow): FullOrder {
  const note = row.note === "" ? undefined : row.note;
  return { id: row.id, totalMinor: row.totalMinor, note };
}

function sumImported(orders: readonly Order[]): number {
  let sum = 0;
  for (const order of orders) sum += order.totalMinor;
  return sum;
}

function sumMade(orders: readonly FullOrder[]): number {
  let sum = 0;
  for (const order of orders) sum += order.totalMinor;
  return sum;
}

const plain: ImportRow[] = [];
for (let i = 0; i < 1_000; i += 1) {
  plain.push({ id: `A-${i}`, totalMinor: 100, note: "" });
}
const noted: ImportRow = { id: "B-1", totalMinor: 100, note: "leave at the door" };

const imported = plain.map(importOrder);
const made = plain.map(makeOrder);
let total = 0;
for (let i = 0; i < 3_000; i += 1) total = sumImported(imported) + sumMade(made);
// The first order with a note arrives after both functions were optimized.
total = sumImported([...imported, importOrder(noted)]);
total += sumMade([...made, makeOrder(noted)]);
console.log("total:", total);
