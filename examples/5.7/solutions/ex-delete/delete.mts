// file: examples/5.7/solutions/ex-delete/delete.mts
// Solution of examples/5.7/exercises/ex-delete/delete.mts.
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

export interface DeletableRepository extends OrderRepository {
  delete(ref: string): Promise<boolean>;
}

interface Entry {
  readonly position: number;
  order: SupplierOrder;
}

// `orders.size + 1` would give the next order the position of one still stored once an
// order is gone, so the next position is a counter that only grows (as `seq` does).
export function createMemoryAdapter(options: {
  tenant: TenantSource;
}): DeletableRepository {
  const byTenant = new Map<string, Map<string, Entry>>();
  let next = 0;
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
        orders.set(order.ref, { position: ++next, order });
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
    delete: async (ref) => mine().delete(ref),
  };
}

// The lines go first: `order_lines` points at `orders`, and the engine refuses to
// remove a row that another row still points at. One synchronous unit, as a write is.
export function createSqliteAdapterWithDelete(options: {
  db: DatabaseSync;
  tenant: TenantSource;
}): DeletableRepository {
  const { db, tenant } = options;
  const adapter = createSqliteAdapter(options); // creates the tables first
  const found = db.prepare("SELECT seq FROM orders WHERE tenant = ? AND ref = ?");
  const dropLines = db.prepare("DELETE FROM order_lines WHERE order_seq = ?");
  const dropOrder = db.prepare("DELETE FROM orders WHERE seq = ?");
  return {
    ...adapter,
    async delete(ref) {
      const id = tenant();
      const head = found.get(id, ref);
      if (head === undefined) return false;
      const seq = Number(head["seq"]);
      db.exec("BEGIN");
      try {
        dropLines.run(seq);
        dropOrder.run(seq);
        db.exec("COMMIT");
      } catch (error) {
        if (db.isTransaction) db.exec("ROLLBACK");
        throw error;
      }
      return true;
    },
  };
}
