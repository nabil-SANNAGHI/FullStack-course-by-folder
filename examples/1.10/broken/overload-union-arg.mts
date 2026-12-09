// file: examples/1.10/broken/overload-union-arg.mts
type Order = { id: string; totalMinor: number };

function findOrders(id: string): Order | undefined;
function findOrders(ids: readonly string[]): Order[];
function findOrders(idOrIds: string | readonly string[]): Order | undefined | Order[] {
  if (typeof idOrIds === "string") return undefined;
  return idOrIds.map((id) => ({ id, totalMinor: 0 }));
}

function fromQuery(query: string | readonly string[]): void {
  console.log(findOrders(query));
}

fromQuery("o-1");
