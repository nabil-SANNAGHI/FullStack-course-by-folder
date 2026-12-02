// file: examples/1.5/catalog-sets.mts
const tenantA = new Set(["MUG", "PEN", "CAP"]);
const tenantB = new Set(["PEN", "HAT"]);
// ReadonlySet: a view without add, delete or clear (checked by tsc only)
const master: ReadonlySet<string> = new Set(["MUG", "PEN", "CAP", "HAT", "BAG"]);

console.log(tenantA.union(tenantB), tenantA.intersection(tenantB));
console.log(tenantA.difference(tenantB)); // in A, not in B: SKUs to offer tenant B
console.log(tenantA.symmetricDifference(tenantB)); // in exactly one of the two
console.log(tenantB.isSubsetOf(master), master.isSupersetOf(tenantA));
console.log(tenantA.isDisjointFrom(tenantB), tenantA.has("PEN")); // no shared value?

type OrderStatus = "draft" | "placed" | "cancelled";
interface OrderRow {
  readonly id: string;
  readonly status: OrderStatus;
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}
const orders: readonly OrderRow[] = [
  { id: "A-1001", status: "placed", totalMinor: 12000 },
  { id: "A-1002", status: "draft", totalMinor: 900 },
  { id: "A-1003", status: "placed", totalMinor: 4500 },
  { id: "A-1004", status: "cancelled", totalMinor: 2500 },
];

// the callback returns each item's group key; items keep their order in a group
const byStatus = Map.groupBy(orders, (order) => order.status);
for (const [status, rows] of byStatus) {
  console.log(status, rows.map((row) => row.id).join(" "));
}
const bySize = Object.groupBy(orders.map((order) => order.totalMinor), (total) =>
  total >= 10000 ? "large" : "small",
);
console.log(bySize, (bySize.large ?? []).length); // typed as maybe missing: ?? []

const counts = new Map<OrderStatus, number>();
for (const order of orders) {
  counts.set(order.status, (counts.get(order.status) ?? 0) + 1); // missing -> 0
}
console.log(counts);
