// file: acme-orders/api-express/src/orders/service.mts
// The order service: what the feature does, with no Express and no file in sight. It
// turns the repository's positions into the opaque cursor of Chapter 4.3 and back.
// The cursor check is a consistency check, not a signature: it refuses a well-formed
// cursor whose id is not the ref at its position, but anyone can build a matching one
// (Chapter 8.11).
import { AppError } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { encodeCursor } from "../../../server/src/codec/cursor.mts";
import type { Cursor } from "../../../server/src/codec/cursor.mts";
import type { OrderRepository } from "./repository.mts";

export interface OrderPage {
  readonly items: readonly SupplierOrder[];
  readonly next?: string;
}

export interface OrderService {
  place(order: SupplierOrder): Promise<void>;
  find(ref: string): SupplierOrder | undefined;
  list(query: { cursor?: Cursor | undefined; limit: number }): Promise<OrderPage>;
  exportLines(): ReturnType<OrderRepository["exportLines"]>;
}

export function createOrderService(repository: OrderRepository): OrderService {
  return {
    place: (order) => repository.put(order),
    find: (ref) => repository.get(ref),
    exportLines: () => repository.exportLines(),
    async list({ cursor, limit }) {
      if (cursor !== undefined) {
        // positions count from 1; the entry just after position - 1 is the one there
        const at = await repository.list(cursor.createdAtMs - 1, 1);
        if (cursor.createdAtMs < 1 || at.items[0]?.order.ref !== cursor.id) {
          throw new AppError("INVALID_INPUT", "cursor does not match");
        }
      }
      const page = await repository.list(cursor?.createdAtMs ?? 0, limit);
      const items = page.items.map((e) => e.order);
      const last = page.items.at(-1);
      if (last === undefined || !page.more) return { items };
      const next = encodeCursor({ createdAtMs: last.position, id: last.order.ref });
      return { items, next };
    },
  };
}
