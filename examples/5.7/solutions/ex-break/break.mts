// file: examples/5.7/solutions/ex-break/break.mts
// Solution of examples/5.7/exercises/ex-break/break.mts.
import type { SupplierOrder } from "../../../../acme-orders/src/index.mts";
import type {
  OrderRepository,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";
import type {
  CurrentUnit,
} from "../../../../acme-orders/api-nest/src/data/transaction.mts";

// A copy of UnitRepository (Section 5.7.8): inside a unit a write is kept, outside one
// it goes straight to the adapter.
class CopyOfUnitRepository implements OrderRepository {
  readonly adapter: OrderRepository;
  readonly current: CurrentUnit;

  constructor(adapter: OrderRepository, current: CurrentUnit) {
    this.adapter = adapter;
    this.current = current;
  }

  async get(ref: string): Promise<SupplierOrder | undefined> {
    return this.current.get()?.writes.get(ref) ?? this.adapter.get(ref);
  }

  async put(order: SupplierOrder): Promise<void> {
    return this.putAll([order]);
  }

  async putAll(orders: readonly SupplierOrder[]): Promise<void> {
    const unit = this.current.get();
    if (unit === undefined) return this.adapter.putAll(orders);
    // the line `if (!unit.open) throw new UnitEndedError();` was here
    for (const order of orders) unit.writes.set(order.ref, order);
  }

  list(afterPosition: number, limit: number): ReturnType<OrderRepository["list"]> {
    return this.adapter.list(afterPosition, limit);
  }

  exportLines(): ReturnType<OrderRepository["exportLines"]> {
    return this.adapter.exportLines();
  }
}

export function broken(adapter: OrderRepository, current: CurrentUnit): OrderRepository {
  return new CopyOfUnitRepository(adapter, current);
}
