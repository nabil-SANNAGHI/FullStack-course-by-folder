// file: acme-orders/api-express/src/orders/repository.mts
// The repository: the only file of the order feature that knows the store and its log.
// The interface is what the service uses; storeRepository adapts the file store.
// The log is the only list the store has: the last line of a ref wins, and a ref keeps
// the position of its first line, so an update does not move it. Positions count from 1.
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";
import { parseSupplierOrder } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { pageAt } from "#lib/paginate.mts";
import type { OrderStore } from "../../../server/src/store/file-store.mts";

export interface Positioned {
  readonly position: number;
  readonly order: SupplierOrder;
}

export interface RepoPage {
  readonly items: readonly Positioned[];
  readonly more: boolean; // true when orders remain after the last item
}

export interface OrderRepository {
  get(ref: string): SupplierOrder | undefined;
  put(order: SupplierOrder): Promise<void>;
  list(afterPosition: number, limit: number): Promise<RepoPage>;
  exportLines(): Readable;
}

export function storeRepository(
  store: OrderStore,
  exportLines: () => Readable,
): OrderRepository {
  return {
    get: (ref) => store.get(ref),
    put: (order) => store.put(order),
    exportLines,
    async list(afterPosition, limit) {
      const byRef = new Map<string, Positioned>();
      for await (const line of createInterface({ input: exportLines() })) {
        const parsed = parseSupplierOrder(JSON.parse(line));
        if (!parsed.ok) continue;
        const { ref } = parsed.value;
        const position = byRef.get(ref)?.position ?? byRef.size + 1;
        byRef.set(ref, { position, order: parsed.value });
      }
      const rest = [...byRef.values()].filter((e) => e.position > afterPosition);
      const { items } = pageAt(rest, 1, limit);
      return { items, more: items.length < rest.length };
    },
  };
}
