// file: examples/5.7/unit-of-work.mts
// The unit of work: the writes of one business operation, kept until it succeeds and
// then stored together by the adapter's all-or-none `putAll`. The current unit travels
// in AsyncLocalStorage (Section 4.6.7). A failure drops the writes: nothing was
// stored, so there is nothing to undo.
import { AsyncLocalStorage } from "node:async_hooks";
import type { SupplierOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";

export class UnitEndedError extends Error {
  constructor() {
    super("the unit of work has ended: this write was not stored");
    this.name = "UnitEndedError";
  }
}

export class Unit {
  readonly writes = new Map<string, SupplierOrder>(); // by ref: the last put wins
  readonly afterCommit: (() => void)[] = [];
  open = true;
}

export class CurrentUnit {
  readonly storage = new AsyncLocalStorage<Unit>();
  get(): Unit | undefined {
    return this.storage.getStore();
  }
}

// What the feature injects: inside a unit a write waits, outside one it goes straight
// to the adapter. `get` inside a unit sees the unit's own writes first; `list` and the
// export read committed data, as another request does.
export function createUnitRepository(
  adapter: OrderRepository, current: CurrentUnit): OrderRepository {
  const putAll = async (orders: readonly SupplierOrder[]): Promise<void> => {
    const unit = current.get();
    if (unit === undefined) return adapter.putAll(orders);
    if (!unit.open) throw new UnitEndedError(); // a handler that outlived its answer
    for (const order of orders) unit.writes.set(order.ref, order);
  };
  return {
    ...adapter,
    get: async (ref) => current.get()?.writes.get(ref) ?? adapter.get(ref),
    put: (order) => putAll([order]),
    putAll,
  };
}

export class TransactionManager {
  readonly adapter: OrderRepository;
  readonly current: CurrentUnit;
  constructor(adapter: OrderRepository, current: CurrentUnit) {
    this.adapter = adapter;
    this.current = current;
  }

  // A side effect of a write belongs after the commit: inside a unit it waits and a
  // failed unit drops it; outside a unit it runs at once.
  afterCommit(callback: () => void): void {
    const unit = this.current.get();
    if (unit?.open === true) unit.afterCommit.push(callback);
    else callback();
  }

  // A call inside a unit joins it: one business operation, one commit.
  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.current.get()?.open === true) return work();
    const unit = new Unit();
    try {
      const result = await this.current.storage.run(unit, work);
      unit.open = false;
      await this.adapter.putAll([...unit.writes.values()]);
      for (const callback of unit.afterCommit) callback(); // only after the commit
      return result;
    } finally {
      unit.open = false; // a failure, or a handler that outlived its answer
    }
  }
}
