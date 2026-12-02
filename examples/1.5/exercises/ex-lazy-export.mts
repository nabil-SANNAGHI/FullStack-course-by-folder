// Starter for the exercise "Challenge: lazy export" (Section 1.5.9). Copy this file
// to examples/1.5/solutions/ex-lazy-export.mts and extend it there.
interface OrderRow {
  readonly id: string;
  readonly status: "draft" | "placed";
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

let read = 0; // how many orders were read from storage
function loadOrders(count: number): OrderRow[] {
  const rows: OrderRow[] = [];
  for (let i = 0; i < count; i += 1) {
    read += 1; // stands in for reading one row from a file or a database
    const status = i % 3 === 0 ? "placed" : "draft"; // every third order is placed
    rows.push({ id: `A-${i}`, status, totalMinor: 1000 + i });
  }
  return rows;
}

// Problem: every step builds a full array, so all orders are read to write 20 lines
function exportFirst(limit: number): string[] {
  return loadOrders(100000)
    .filter((order) => order.status === "placed")
    .map((order) => `${order.id},${order.totalMinor}`)
    .slice(0, limit);
}

const lines = exportFirst(20);
console.log("lines:", lines.length, "last:", lines.at(-1), "orders read:", read);
