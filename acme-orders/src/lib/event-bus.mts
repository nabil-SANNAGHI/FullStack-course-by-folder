// file: acme-orders/src/lib/event-bus.mts
// A typed, in-process event bus. `Events` maps each event name to its payload type, so
// `emit("order.shipped", payload)` is checked against that name (Sections 1.11.4 and
// 1.11.6). It is synchronous and lives in one process: Node's EventEmitter (Chapter
// 4.6) and a durable queue (Part 08) solve the problems this one does not.

export type Handler<Payload> = (payload: Payload) => void;

// `object` and not Record<string, unknown>: an interface of events has no index
// signature and would not satisfy that constraint.
export class EventBus<Events extends object> {
  // One optional Set of handlers per event name: a mapped type (Section 1.11.6).
  readonly #handlers: { [K in keyof Events]?: Set<Handler<Events[K]>> } = {};

  // Returns a function that removes this handler again (Section 1.7.7).
  on<K extends keyof Events>(name: K, handler: Handler<Events[K]>): () => void {
    const handlers = this.#handlers[name] ?? new Set<Handler<Events[K]>>();
    this.#handlers[name] = handlers;
    handlers.add(handler);
    return () => {
      handlers.delete(handler);
    };
  }

  // Calls the handlers in the order they were added and returns how many ran. It
  // iterates a copy, so a handler may unsubscribe itself. A handler that throws stops
  // the emit: the error reaches the caller and the later handlers do not run.
  emit<K extends keyof Events>(name: K, payload: Events[K]): number {
    const copy = [...(this.#handlers[name] ?? [])];
    for (const handler of copy) handler(payload);
    return copy.length;
  }
}
