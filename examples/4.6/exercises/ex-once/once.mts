// file: examples/4.6/exercises/ex-once/once.mts
// Exercise 2 (Sections 4.6.4 and 4.6.12): subscribe to one event of the lab's
// ServerEvents; the listener runs at most once. The result is a Disposable: dropping
// it before the event removes the listener (a `using` block does that). Today the
// listener fires once but dropping the subscription does nothing.
import type { EventEmitter } from "node:events";
import type {
  ServerEventMap,
  ServerEvents,
} from "../../../../acme-orders/server/src/events/server-events.mts";

export function subscribeOnce<K extends keyof ServerEventMap>(
  events: ServerEvents,
  name: K,
  listener: (...args: ServerEventMap[K]) => void,
): Disposable {
  const untyped: EventEmitter = events;
  untyped.once(name, listener);
  return { [Symbol.dispose]: () => {} };
}
