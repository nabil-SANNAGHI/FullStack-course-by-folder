// file: examples/5.7/exercises/ex-delete/delete.mts
// Exercise: `delete(ref)` on the port, the fake and the SQL adapter (Sections 5.7.2,
// 5.7.5 and 5.7.6).
import { Readable } from "node:stream";
import type { DatabaseSync } from "node:sqlite";
import type { SupplierOrder } from "../../../../acme-orders/src/index.mts";
import {
  line, validated,
} from "../../../../acme-orders/api-nest/src/data/order-lines.mts";
import type {
  OrderRepository, TenantSource,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";
import {
  createSqliteAdapter,
} from "../../../../acme-orders/api-nest/src/data/sqlite-adapter.mts";

// The port with the new method: true when an order of this tenant was removed.
export interface DeletableRepository extends OrderRepository {
  delete(ref: string): Promise<boolean>;
}

interface Entry {
  readonly position: number;
  order: SupplierOrder;
}

// 1. The fake: a copy of createMemoryAdapter (Section 5.7.6) with `delete`. Think about
//    the position of an order stored after a delete.
export function createMemoryAdapter(options: {
  tenant: TenantSource;
}): DeletableRepository {
  const byTenant = new Map<string, Map<string, Entry>>();
  const mine = (): Map<string, Entry> => {
    const id = options.tenant();
    let orders = byTenant.get(id);
    if (orders === undefined) byTenant.set(id, (orders = new Map()));
    return orders;
  };
  const putAll = async (input: readonly SupplierOrder[]): Promise<void> => {
    const orders = mine();
    for (const order of validated(input)) {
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
    delete: async () => false,
  };
}

// 2. The SQL adapter: the live one plus `delete`. The tables are in Section 5.7.7
//    (`orders`, and `order_lines` that points at it).
export function createSqliteAdapterWithDelete(options: {
  db: DatabaseSync;
  tenant: TenantSource;
}): DeletableRepository {
  return {
    ...createSqliteAdapter(options),
    delete: async () => false,
  };
}
