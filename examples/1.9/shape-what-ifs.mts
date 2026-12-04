// file: examples/1.9/shape-what-ifs.mts
interface Order {
  id: string;
  note?: string; // ?: the property may be missing
  totalMinor: number;
}

class OrderRow {
  readonly id: string;
  readonly note: string | undefined;
  readonly totalMinor: number;
  constructor(id: string, note: string | undefined, totalMinor: number) {
    this.id = id; // the constructor writes every field, always in this order
    this.note = note;
    this.totalMinor = totalMinor;
  }
}

function totalOf(order: Order): number {
  return order.totalMinor;
}

function rowTotal(row: OrderRow): number {
  return row.totalMinor;
}

let sum = 0;
for (let i = 0; i < 300_000; i += 1) {
  sum += totalOf({ id: `A-${i}`, note: "gift", totalMinor: 100 });
  sum += rowTotal(new OrderRow(`B-${i}`, undefined, 100));
}

// What if one order has a property deleted? (delete removes a property.)
const edited: Order = { id: "A-x", note: "gift", totalMinor: 100 };
delete edited.note;
sum += totalOf(edited);

// What if a class instance has a note where the others had undefined?
sum += rowTotal(new OrderRow("B-x", "gift", 100));
console.log("sum:", sum);
