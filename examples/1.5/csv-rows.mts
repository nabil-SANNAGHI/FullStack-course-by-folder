// file: examples/1.5/csv-rows.mts
interface OrderRow {
  readonly id: string;
  readonly tenantId: string;
  readonly status: "draft" | "placed";
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

class OrderBatch {
  readonly #rows: readonly OrderRow[];

  constructor(rows: readonly OrderRow[]) {
    this.#rows = [...rows];
  }

  // *: a generator method; yield* hands out every item of the array
  *[Symbol.iterator](): Generator<OrderRow, void, undefined> {
    yield* this.#rows;
  }
}

let read = 0; // how many orders left the batch
function* counted(source: Iterable<OrderRow>): Generator<OrderRow, void, undefined> {
  for (const row of source) {
    read += 1;
    yield row;
  }
}

const toLine = (o: OrderRow): string => `${o.id},${o.tenantId},${o.totalMinor}`;

function* csvRows(orders: Iterable<OrderRow>): Generator<string, void, undefined> {
  yield "id,tenant,total"; // header line
  for (const order of orders) {
    if (order.status === "placed") yield toLine(order);
  }
}

const batch = new OrderBatch(
  Array.from({ length: 200000 }, (_, i) => ({
    id: `A-${i}`,
    tenantId: "acme",
    status: i % 2 === 0 ? "placed" : "draft", // every other order is placed
    totalMinor: 1000 + i,
  })),
);

let written = 0;
for (const line of csvRows(counted(batch))) {
  console.log(line);
  written += 1;
  if (written === 3) break; // the consumer wants three lines only
}
console.log("orders read:", read);

read = 0; // the eager way: two full arrays before the first line
const eager = [...counted(batch)].filter((o) => o.status === "placed").map(toLine);
console.log("eager read:", read, "lines built:", eager.length);
