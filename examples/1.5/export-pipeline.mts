// file: examples/1.5/export-pipeline.mts
interface OrderRow {
  readonly id: string;
  readonly status: "draft" | "placed";
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

let pulled = 0; // how many orders left the source
function* orders(): Generator<OrderRow, void, undefined> {
  for (let i = 0; i < 200000; i += 1) {
    pulled += 1;
    const status = i % 2 === 0 ? "placed" : "draft"; // every other order is placed
    yield { id: `A-${i}`, status, totalMinor: 1000 + i };
  }
}

const isPlaced = (o: OrderRow): boolean => o.status === "placed";
const toLine = (o: OrderRow): string => `${o.id},${o.totalMinor}`;

const eager = Array.from(orders()).filter(isPlaced).map(toLine).slice(0, 50);
console.log("array:", eager.length, "lines, pulled", pulled);

pulled = 0;
const lazy = orders().filter(isPlaced).map(toLine).take(50).toArray();
console.log("helpers:", lazy.length, "lines, pulled", pulled);
console.log("same lines:", lazy.join() === eager.join(), "last:", lazy[49]);
