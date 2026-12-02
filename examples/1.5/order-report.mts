// file: examples/1.5/order-report.mts
type OrderStatus = "draft" | "placed" | "cancelled";

interface OrderRow {
  readonly id: string;
  readonly tenantId: string;
  readonly status: OrderStatus;
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

// the n largest totals; equal totals ordered by id
function topOrders(orders: readonly OrderRow[], n: number): OrderRow[] {
  return orders
    // b - a sorts descending; a tie gives 0, falsy, so || compares ids instead
    .toSorted((a, b) => b.totalMinor - a.totalMinor || a.id.localeCompare(b.id))
    .slice(0, n); // copies items from index 0 up to (not including) n
}

// returns a new array with the row that has the same id replaced
function replaceRow(orders: readonly OrderRow[], row: OrderRow): readonly OrderRow[] {
  const index = orders.findIndex((order) => order.id === row.id);
  if (index === -1) return orders; // with(-1, row) would replace the last row
  return orders.with(index, row);
}

const orders: readonly OrderRow[] = [
  { id: "A-1003", tenantId: "t1", status: "placed", totalMinor: 4500 },
  { id: "A-1001", tenantId: "t1", status: "placed", totalMinor: 12000 },
  { id: "A-1004", tenantId: "t1", status: "draft", totalMinor: 900 },
  { id: "A-1002", tenantId: "t1", status: "placed", totalMinor: 4500 },
];

const fix: OrderRow = {
  id: "A-1004",
  tenantId: "t1",
  status: "draft",
  totalMinor: 15000,
};
const corrected = replaceRow(orders, fix);
const unknown = replaceRow(orders, { ...fix, id: "A-9999" }); // no such row
const label = (order: OrderRow): string => `${order.id}:${order.totalMinor}`;
console.log(topOrders(orders, 3).map(label).join(" "));
console.log(topOrders(corrected, 3).map(label).join(" "));
console.log(unknown === orders, orders.map(label).join(" ")); // input untouched
