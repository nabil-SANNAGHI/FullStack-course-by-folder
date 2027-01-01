// file: examples/5.7/file-adapter.mts
// The file store of Section 4.5 behind the port of Section 5.7.2. The store is shared by
// every tenant, so the adapter keeps them apart with the key "<tenant>:<ref>" and asks
// tenant() on every call. No path is ever built from a tenant or a ref.
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { AppError, parseSupplierOrder } from "../../acme-orders/src/index.mts";
import type { SupplierOrder } from "../../acme-orders/src/index.mts";
import { storeRepository } from "../../acme-orders/api-express/src/orders/repository.mts";
import type { OrderStore } from "../../acme-orders/server/src/store/file-store.mts";
import type { OrderRepository } from "./order-repository.mts";

export interface FileAdapterOptions {
  readonly store: OrderStore;
  readonly lines: () => Readable; // the store's log, read back (Section 4.5.4)
  readonly tenant: () => string; // throws when no tenant is resolved: fail closed
}

const line = (order: SupplierOrder): string => `${JSON.stringify(order)}\n`;

// Every order is checked before the first one is stored.
function validated(orders: readonly SupplierOrder[]): SupplierOrder[] {
  return orders.map((order) => {
    const parsed = parseSupplierOrder(order);
    if (!parsed.ok) throw new AppError("INVALID_INPUT", "the order is not valid");
    return parsed.value;
  });
}

export function createFileAdapter(options: FileAdapterOptions): OrderRepository {
  const { store, lines, tenant } = options;
  const exportLines = (): Readable => {
    const prefix = `${tenant()}:`; // read now: the stream is read later
    return Readable.from(async function* () {
      // opened here, not above: a stream opened before anyone iterates loses lines
      for await (const text of createInterface({ input: lines() })) {
        const row = JSON.parse(text) as SupplierOrder;
        if (row.ref.startsWith(prefix)) {
          yield line({ ...row, ref: row.ref.slice(prefix.length) });
        }
      }
    }());
  };
  const listing = storeRepository(store, exportLines);
  const putAll = async (input: readonly SupplierOrder[]): Promise<void> => {
    const prefix = `${tenant()}:`;
    for (const order of validated(input)) {
      await store.put({ ...order, ref: prefix + order.ref });
    }
  };
  return {
    async get(ref) {
      const found = store.get(`${tenant()}:${ref}`);
      return found === undefined ? undefined : { ...found, ref };
    },
    put: (order) => putAll([order]),
    putAll,
    list: (afterPosition, limit) => listing.list(afterPosition, limit),
    exportLines,
  };
}
