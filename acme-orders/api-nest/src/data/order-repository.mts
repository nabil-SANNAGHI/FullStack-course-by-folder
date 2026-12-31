// file: acme-orders/api-nest/src/data/order-repository.mts
// The port: what the order feature needs from storage, and nothing about how it is
// kept. Every method that may touch a disk or a network returns a Promise, so an adapter
// over a database driver fits (the 5.2 interface had a synchronous get). Each adapter
// keeps the tenants apart: it asks `tenant()` on every call and fails closed.
import type { Readable } from "node:stream";
import type { SupplierOrder } from "acme-orders";
import type {
  Positioned, RepoPage,
} from "../../../api-express/src/orders/repository.mts";

export type { Positioned, RepoPage };

export interface OrderRepository {
  get(ref: string): Promise<SupplierOrder | undefined>;
  put(order: SupplierOrder): Promise<void>;
  // All or none: an invalid order, or a failure, stores nothing of this call.
  putAll(orders: readonly SupplierOrder[]): Promise<void>;
  // Orders of the tenant after `afterPosition`, in the order first stored; an update
  // keeps its position. Positions increase; they need not be consecutive.
  list(afterPosition: number, limit: number): Promise<RepoPage>;
  // One JSON line per order of the tenant; the last line of a ref wins.
  exportLines(): Readable;
}

// How an adapter learns whose data this call is for (the TenantContext in the app).
export type TenantSource = () => string;
