// file: examples/1.5/clinic-stale-index.mts
// A small copy of the lab's index shape (Section 1.5.7): ids filed by status.
type Status = "draft" | "placed";
interface Order {
  readonly id: string;
  status: Status;
}

class StatusIndex {
  #idsByStatus = new Map<Status, Set<string>>();

  file(order: Order): void {
    for (const ids of this.#idsByStatus.values()) ids.delete(order.id);
    const ids = this.#idsByStatus.get(order.status) ?? new Set<string>();
    this.#idsByStatus.set(order.status, ids.add(order.id)); // add returns the Set
  }

  count(status: Status): number {
    return (this.#idsByStatus.get(status) ?? new Set<string>()).size;
  }
}

const a1: Order = { id: "A-1", status: "draft" };
const orders: Order[] = [a1, { id: "A-2", status: "draft" }];
const index = new StatusIndex();
for (const order of orders) index.file(order);

// recount from the orders themselves: slow but always current
function recountPlaced(): number {
  return (Map.groupBy(orders, (order) => order.status).get("placed") ?? []).length;
}

a1.status = "placed"; // broken: the order changed and nobody told the index
console.log("index:", index.count("placed"), "recount:", recountPlaced());

index.file(a1); // fix: refresh at every change
console.log("index:", index.count("placed"), "recount:", recountPlaced());
