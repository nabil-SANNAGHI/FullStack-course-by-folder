// file: acme-orders/src/orders/order-index.mts
// An in-memory index of orders: a Map by id and a Map of id Sets by status, kept next
// to the orders so reads need no scan (Section 1.5.7). The index cannot see place() or
// cancel() happen, so callers call refresh(id) after changing an order.
import type { OrderId, TenantId } from "../domain/ids.mts";
import type { Order, OrderStatus } from "./order.mts";

export interface Reconciliation {
  readonly unknown: Set<OrderId>; // shipped ids the index does not hold
  readonly notShipped: Set<OrderId>; // placed orders missing from the shipped list
}

export class OrderIndex {
  #byId = new Map<OrderId, Order>();
  #idsByStatus = new Map<OrderStatus, Set<OrderId>>();

  get size(): number {
    return this.#byId.size;
  }

  add(order: Order): void {
    if (this.#byId.has(order.id)) {
      throw new RangeError(`order ${order.id} is already indexed`);
    }
    this.#byId.set(order.id, order);
    this.#file(order);
  }

  get(id: OrderId): Order | undefined {
    return this.#byId.get(id);
  }

  // Moves the id to the set of the order's current status.
  refresh(id: OrderId): void {
    const order = this.#byId.get(id);
    if (order === undefined) throw new RangeError(`order ${id} is not indexed`);
    for (const ids of this.#idsByStatus.values()) ids.delete(id);
    this.#file(order);
  }

  // for...of and spread over the index give the orders in the order add() saw them.
  *[Symbol.iterator](): Generator<Order, void, undefined> {
    yield* this.#byId.values();
  }

  // Lazy: looks up one order per item the consumer asks for.
  *withStatus(status: OrderStatus): Generator<Order, void, undefined> {
    for (const id of this.#idsByStatus.get(status) ?? []) {
      const order = this.#byId.get(id);
      if (order !== undefined) yield order;
    }
  }

  countByStatus(): Map<OrderStatus, number> {
    const counts = new Map<OrderStatus, number>();
    for (const [status, ids] of this.#idsByStatus) {
      if (ids.size > 0) counts.set(status, ids.size); // no rows for empty statuses
    }
    return counts;
  }

  byTenant(): Map<TenantId, Order[]> {
    return Map.groupBy(this.#byId.values(), (order) => order.tenantId);
  }

  // Compares the warehouse's list of shipped ids with the index.
  reconcile(shippedIds: ReadonlySet<OrderId>): Reconciliation {
    const placed = this.#idsByStatus.get("placed") ?? new Set<OrderId>();
    return {
      unknown: shippedIds.difference(this.#byId), // a Map is set-like by its keys
      notShipped: placed.difference(shippedIds),
    };
  }

  // Get-or-create by hand: getOrInsertComputed is not typed under lib es2025.
  #file(order: Order): void {
    let ids = this.#idsByStatus.get(order.status);
    if (ids === undefined) {
      ids = new Set<OrderId>();
      this.#idsByStatus.set(order.status, ids);
    }
    ids.add(order.id);
  }
}
