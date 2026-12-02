// file: examples/1.5/order-batch.mts
interface OrderRow {
  readonly id: string;
  readonly tenantId: string;
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

class OrderBatch {
  readonly #rows: readonly OrderRow[]; // private (Section 1.3.5): never handed out

  constructor(rows: readonly OrderRow[]) {
    this.#rows = [...rows]; // a copy, so the caller's array cannot change the batch
  }

  // [Symbol.iterator]: a method whose key is the symbol (computed key, Section 1.4.2)
  [Symbol.iterator](): Iterator<OrderRow> {
    const rows = this.#rows;
    let index = 0; // each call gets its own index, kept by a closure (Section 1.1.5)
    return {
      next(): IteratorResult<OrderRow> {
        const row = rows[index];
        if (row === undefined) return { value: undefined, done: true };
        index += 1;
        return { value: row, done: false };
      },
    };
  }
}

const batch = new OrderBatch([
  { id: "A-1001", tenantId: "acme", totalMinor: 12000 },
  { id: "A-1002", tenantId: "beta", totalMinor: 900 },
  { id: "A-1003", tenantId: "acme", totalMinor: 4500 },
]);

for (const row of batch) console.log(row.id, row.totalMinor);
const [first, ...rest] = batch; // ...rest collects the remaining items in an array
console.log(first?.id, rest.length); // ?.: first is undefined for an empty batch
console.log(new Set(Array.from(batch, (row) => row.tenantId)));
console.log([...batch].length, Array.from(batch, (row) => row.id)); // a second pass
