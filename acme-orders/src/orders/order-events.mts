// file: acme-orders/src/orders/order-events.mts
// The order lifecycle as events on a typed bus (Section 1.11.9). The event names and
// their payloads are derived from OrderState, so a new state adds its event by itself.
// This answers Section 1.5.7: the OrderIndex cannot see an order change, but it can
// listen for the announcement.
import { EventBus } from "#lib/event-bus.mts";
import type { Order } from "./order.mts";
import type { OrderIndex } from "./order-index.mts";
import type { OrderState } from "./order-state.mts";

// "order.draft", "order.placed", ...: one name per state, with that state as payload.
// `as` in a mapped type renames each key (Section 1.11.6).
export type OrderEventMap = {
  [S in OrderState as `order.${S["status"]}`]: S;
};
export type OrderEventName = keyof OrderEventMap;

export function createOrderEvents(): EventBus<OrderEventMap> {
  return new EventBus<OrderEventMap>();
}

// Announces the order's current state; returns how many handlers ran. The name is
// built from the status, so TypeScript sees a union of names and does not pair each
// name with its payload: a mismatch here would compile (Section 1.11.10).
export function announce(bus: EventBus<OrderEventMap>, order: Order): number {
  const state = order.state;
  return bus.emit(`order.${state.status}`, state);
}

const INDEXED_EVENTS = ["order.placed", "order.shipped", "order.cancelled"] as const;

// Refreshes the index whenever one of those events fires, and returns one function
// that unsubscribes from all of them.
export function keepIndexFresh(
  bus: EventBus<OrderEventMap>,
  index: OrderIndex,
): () => void {
  const stops = INDEXED_EVENTS.map((name) =>
    bus.on(name, (state) => index.refresh(state.id)),
  );
  return () => {
    for (const stop of stops) stop();
  };
}
