// file: examples/1.10/find-orders.mts
function reveal(_value: unknown): void {}

type Order = { id: string; totalMinor: number };

// Map<string, Order>: a Map from string keys to Order values (Section 1.11.2).
const byId = new Map<string, Order>([
  ["o-1", { id: "o-1", totalMinor: 4000 }],
  ["o-2", { id: "o-2", totalMinor: 900 }],
]);

function findOrders(id: string): Order | undefined;
function findOrders(ids: readonly string[]): Order[]; // readonly: not changed here
function findOrders(idOrIds: string | readonly string[]): Order | undefined | Order[] {
  if (typeof idOrIds === "string") {
    return byId.get(idOrIds);
  }
  const found: Order[] = [];
  for (const id of idOrIds) {
    const order = byId.get(id);
    if (order !== undefined) found.push(order);
  }
  return found;
}

const one = findOrders("o-1");
const many = findOrders(["o-1", "o-9", "o-2"]);
reveal(one);
reveal(many);
console.log(one?.totalMinor, many.length);
