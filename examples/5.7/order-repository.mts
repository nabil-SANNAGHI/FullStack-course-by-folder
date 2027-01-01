// file: examples/5.7/order-repository.mts
// The port: what the order feature needs from storage, owned by the feature. Every
// method returns a Promise, because a database driver does not answer at once.
import type { Readable } from "node:stream";
import type { SupplierOrder } from "./order-cut.mts";

export interface Positioned {
  readonly position: number;
  readonly order: SupplierOrder;
}

export interface OrderRepository {
  // one order, or undefined: absence is an answer, not a failure
  get(ref: string): Promise<SupplierOrder | undefined>;
  // an insert or an update of the same ref
  put(order: SupplierOrder): Promise<void>;
  // all or none: a batch the supplier retries must not be half stored
  putAll(orders: readonly SupplierOrder[]): Promise<void>;
  // a cursor, not an offset: orders after a position, so a page is stable (4.3.10)
  list(afterPosition: number, limit: number): Promise<{
    readonly items: readonly Positioned[];
    readonly more: boolean;
  }>;
  // one JSON line per order, as a stream: a large export is never held whole
  exportLines(): Readable;
}
