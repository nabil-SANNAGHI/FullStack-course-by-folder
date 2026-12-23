// file: examples/4.6/solutions/ex-once/once.mts
// Exercise 2 (Sections 4.6.4 and 4.6.12): a subscription that removes itself when it
// fires and when it is disposed; disposing twice is harmless.
import type {
  ServerEventMap,
  ServerEvents,
} from "../../../../acme-orders/server/src/events/server-events.mts";

export function subscribeOnce<K extends keyof ServerEventMap>(
  events: ServerEvents,
  name: K,
  listener: (...args: ServerEventMap[K]) => void,
): Disposable {
  const subscription = events.subscribe(name, (...args) => {
    subscription[Symbol.dispose]();
    listener(...args);
  });
  return subscription;
}
