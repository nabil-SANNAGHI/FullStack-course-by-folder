// file: examples/1.10/find-orders-union.mts
function reveal(_value: unknown): void {}

type Order = { id: string; totalMinor: number };

function findOrders(id: string): Order | undefined;
function findOrders(ids: readonly string[]): Order[];
function findOrders(idOrIds: string | readonly string[]): Order | undefined | Order[];
function findOrders(idOrIds: string | readonly string[]): Order | undefined | Order[] {
  if (typeof idOrIds === "string") return undefined;
  return idOrIds.map((id) => ({ id, totalMinor: 0 }));
}

function fromQuery(query: string | readonly string[]): void {
  reveal(findOrders(query));
  console.log(findOrders(query));
}

fromQuery(["o-1"]);
