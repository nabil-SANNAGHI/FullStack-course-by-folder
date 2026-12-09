// file: examples/1.9/shape-no-delete.mts
// shape-what-ifs.mts without the `delete`: every order keeps its note property.
// Run: node --trace-opt --trace-deopt examples/1.9/shape-no-delete.mts \
//   | grep -E "totalOf|rowTotal" | grep -c deoptimiz
// prints 0: no deoptimization line for either function, although --trace-opt
// shows both were optimized (optimization to MAGLEV).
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
    this.id = id;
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

// The same edited order as shape-what-ifs.mts, but its note is not deleted.
const edited: Order = { id: "A-x", note: "gift", totalMinor: 100 };
sum += totalOf(edited);

sum += rowTotal(new OrderRow("B-x", "gift", 100));
console.log("sum:", sum);
