// file: acme-orders/api-nest/src/data/file-adapter.mts
// The file store of Section 4.5 behind the port. The store is shared by every tenant, so
// the adapter keeps them apart with the key "<tenant>:<ref>" (the wrapper of Chapter 5.6,
// now inside the adapter), and the export holds only this tenant's lines. A batch is
// validated first and then stored one by one: not crash-atomic (Section 5.7.4).
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import type { SupplierOrder } from "acme-orders";
import { storeRepository } from "../../../api-express/src/orders/repository.mts";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import { line, validated } from "./order-lines.mts";
import type { OrderRepository, TenantSource } from "./order-repository.mts";

export interface FileAdapterOptions {
  readonly store: OrderStore;
  readonly lines: () => Readable; // the store's log, read back
  readonly tenant: TenantSource;
}

export function createFileAdapter(options: FileAdapterOptions): OrderRepository {
  const { store, lines, tenant } = options;
  const exportLines = (): Readable => {
    const prefix = `${tenant()}:`; // read now: the stream is read later
    return Readable.from(async function* () {
      // opened here, not above: a line read before anyone iterates would be lost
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
