// file: examples/1.11/order-types.mts
function reveal(_value: unknown): void {}

type Status = "draft" | "placed" | "shipped";
type Order = {
  id: string;
  tenantId: string;
  status: Status;
  note?: string;
  lines: { sku: string; quantity: number }[];
};

// Derived from Order: they change when Order changes.
type OrderDraft = Omit<Order, "id" | "status">;
type OrderPatch = Partial<Omit<Order, "id">>;
type OrderSummary = Pick<Order, "id" | "status">;

// One entry per Status member: no more, no fewer.
const statusLabels: Record<Status, string> = {
  draft: "Being edited",
  placed: "Waiting for stock",
  shipped: "On its way",
};
// Any string is a key here, so a read may find nothing.
const stock: Record<string, number> = { MUG: 40 };
// Compiles although two statuses are missing: no key check at all.
const loose: Record<string, string> = { draft: "Being edited" };

function label(status: Status): string {
  return statusLabels[status];
}

function applyPatch(order: Order, patch: OrderPatch): Order {
  return { ...order, ...patch };
}

const order: Order = { id: "A-1", tenantId: "acme", status: "draft", lines: [] };
const summary: OrderSummary = { id: order.id, status: "placed" };
const draft: OrderDraft = { tenantId: "acme", lines: [] };

reveal(statusLabels.draft);
reveal(statusLabels[order.status]);
reveal(stock["MUG"]);
reveal(stock["PEN"]);
reveal(loose["placed"]);

console.log(label(summary.status), applyPatch(order, { status: "placed" }).status);
console.log(draft, stock["PEN"]);
