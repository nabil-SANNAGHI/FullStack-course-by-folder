// file: examples/5.2/layers/orders/repository.mts
// The repository: reads and writes orders. No rules, no Express.
export interface Order {
  readonly ref: string;
  readonly qty: number;
}

const rows = new Map<string, Order>();

export function find(ref: string): Order | undefined {
  return rows.get(ref);
}

export function save(order: Order): void {
  rows.set(order.ref, order);
}
