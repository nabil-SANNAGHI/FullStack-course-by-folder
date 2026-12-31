// file: acme-orders/api-nest/src/data/memory-adapter.mts
// The fake: orders in a Map per tenant. It is also a real adapter (a test, a demo, a
// cache), and the one that shows the contract with the least code. The tenant picks the
// inner Map, so no other tenant's order is reachable from this call.
import { Readable } from "node:stream";
import type { SupplierOrder } from "acme-orders";
import { line, validated } from "./order-lines.mts";
import type { OrderRepository, TenantSource } from "./order-repository.mts";

interface Entry {
  readonly position: number;
  order: SupplierOrder;
}

export function createMemoryAdapter(options: { tenant: TenantSource }): OrderRepository {
  const byTenant = new Map<string, Map<string, Entry>>();
  const mine = (): Map<string, Entry> => {
    const id = options.tenant();
    let orders = byTenant.get(id);
    if (orders === undefined) byTenant.set(id, (orders = new Map()));
    return orders;
  };
  const putAll = async (input: readonly SupplierOrder[]): Promise<void> => {
    const orders = mine();
    const all = validated(input);
    for (const order of all) {
      const known = orders.get(order.ref);
      if (known === undefined) {
        orders.set(order.ref, { position: orders.size + 1, order });
      } else {
        known.order = order;
      }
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
    exportLines: () => Readable.from([...mine().values()].map((e) => line(e.order))),
  };
}
