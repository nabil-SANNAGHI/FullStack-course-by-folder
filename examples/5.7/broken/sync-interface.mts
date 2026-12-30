// file: examples/5.7/broken/sync-interface.mts
// The 5.2 shape of the repository: a synchronous get. The first adapter over a driver
// cannot implement it, because a driver call returns a promise.
import type { SupplierOrder } from "../order-cut.mts";

interface SyncOrders {
  get(ref: string): SupplierOrder | undefined;
}

declare function driverGet(ref: string): Promise<SupplierOrder | undefined>;

export const adapter: SyncOrders = {
  get: (ref) => driverGet(ref),
};
