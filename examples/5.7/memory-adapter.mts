// file: examples/5.7/memory-adapter.mts
// The fake: orders in a Map per tenant. It needs no mock library, it works like the
// real adapters, and the tenant picks the inner Map: no other tenant's order is in reach.
import { Readable } from "node:stream";
import type { SupplierOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";

interface Entry {
  readonly position: number;
  order: SupplierOrder;
}

export function createMemoryAdapter(options: { tenant: () => string }): OrderRepository {
  const byTenant = new Map<string, Map<string, Entry>>();
  const mine = (): Map<string, Entry> => {
    const id = options.tenant(); // throws when no tenant is resolved: fail closed
    const found = byTenant.get(id) ?? new Map<string, Entry>();
    byTenant.set(id, found);
    return found;
  };
  const putAll = async (input: readonly SupplierOrder[]): Promise<void> => {
    const orders = mine();
    if (input.some((o) => o.ref === "")) throw new Error("the order is not valid");
    for (const order of input) {
      const known = orders.get(order.ref);
      if (known === undefined) {
        orders.set(order.ref, { position: orders.size + 1, order });
      }
      else known.order = order; // an update keeps its place
    }
  };
  return {
    get: async (ref) => mine().get(ref)?.order,
    put: (order) => putAll([order]),
    putAll,
    async list(afterPosition, limit) {
      const rest = [...mine().values()].filter((e) => e.position > afterPosition);
      const items = rest.slice(0, limit)
        .map(({ position, order }) => ({ position, order }));
      return { items, more: items.length < rest.length };
    },
    exportLines: () =>
      Readable.from([...mine().values()].map((e) => `${JSON.stringify(e.order)}\n`)),
  };
}
