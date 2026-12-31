// file: acme-orders/api-nest/src/data/transaction.mts
// The unit of work (Section 5.7.8): the writes of one business operation, kept until it
// succeeds and then stored together by the adapter's all-or-none `putAll`. The current
// unit travels in AsyncLocalStorage (Section 4.6.7), so a repository finds it without a
// parameter. A failure drops the writes: nothing was stored, so there is nothing to undo.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Readable } from "node:stream";
import { Inject, Injectable } from "@nestjs/common";
import type { SupplierOrder } from "acme-orders";
import { ORDER_ADAPTER } from "../tokens.mts";
import type { OrderRepository } from "./order-repository.mts";

export class UnitEndedError extends Error {
  constructor() {
    super("the unit of work has ended: this write was not stored");
    this.name = "UnitEndedError";
  }
}

export class Unit {
  // by ref: a second put of the same ref inside one unit replaces the first
  readonly writes = new Map<string, SupplierOrder>();
  readonly afterCommit: (() => void)[] = []; // side effects that wait for the commit
  open = true;
}

@Injectable()
export class CurrentUnit {
  readonly storage = new AsyncLocalStorage<Unit>();

  // The unit of this call chain, open or ended.
  get(): Unit | undefined {
    return this.storage.getStore();
  }
}

// What the feature injects: inside a unit a write is kept, outside one it goes straight
// to the adapter. `get` inside a unit sees the unit's own writes first; `list` and the
// export read committed data, as another request does.
export class UnitRepository implements OrderRepository {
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
    // a handler that outlived its answer (a timeout) writes into a unit already ended
    if (!unit.open) throw new UnitEndedError();
    for (const order of orders) unit.writes.set(order.ref, order);
  }

  list(afterPosition: number, limit: number): ReturnType<OrderRepository["list"]> {
    return this.adapter.list(afterPosition, limit); // committed orders only
  }

  exportLines(): Readable {
    return this.adapter.exportLines();
  }
}

@Injectable()
export class TransactionManager {
  readonly adapter: OrderRepository;
  readonly current: CurrentUnit;

  constructor(@Inject(ORDER_ADAPTER) adapter: OrderRepository, current: CurrentUnit) {
    this.adapter = adapter;
    this.current = current;
  }

  // A side effect of a write (a log row, an event) belongs after the commit: inside a
  // unit it waits and a failed unit drops it; outside one it runs at once. A callback
  // that throws fails the request after the commit, so keep it to logging and emitting
  // (the reliable form is an outbox, Chapter 5.8).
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
