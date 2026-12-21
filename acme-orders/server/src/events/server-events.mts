// file: acme-orders/server/src/events/server-events.mts
// Typed server events around the order store (Sections 4.6.2 to 4.6.8).
import { EventEmitter } from "node:events";
import { getContext } from "../context/request-context.mts";
import type { OrderStore } from "../store/file-store.mts";

export interface OrderStored {
  readonly ref: string;
  readonly requestId: string | undefined;
}

export type ServerEventMap = {
  "order.stored": [OrderStored];
  error: [Error];
};

export class ServerEvents extends EventEmitter<ServerEventMap> {
  constructor() {
    // Per instance, not process-wide: an async listener's rejection becomes an
    // 'error' event on this emitter only.
    super({ captureRejections: true });
  }

  subscribe<K extends keyof ServerEventMap>(
    name: K,
    listener: (...args: ServerEventMap[K]) => void,
  ): Disposable {
    // The generic overloads of on() cannot match a generic K; the untyped view can.
    const untyped: EventEmitter = this;
    untyped.on(name, listener);
    return { [Symbol.dispose]: () => void untyped.off(name, listener) };
  }
}

// The put is already done when this runs, so a throwing listener does not fail it
// (a throwing 'error' listener still does).
function publish(events: ServerEvents, event: OrderStored): void {
  try {
    events.emit("order.stored", event);
  } catch (error) {
    const reason = error instanceof Error ? error : new Error(String(error));
    if (events.listenerCount("error") > 0) events.emit("error", reason);
    else process.emitWarning(reason);
  }
}

// A decorator: every member delegates except put, which emits once the put resolves.
// The request id is read at emit time, in the context of the put's caller.
export function withEvents(store: OrderStore, events: ServerEvents): OrderStore {
  return {
    get size() {
      return store.size;
    },
    get logSize() {
      return store.logSize;
    },
    get repairedTail() {
      return store.repairedTail;
    },
    get: (ref) => store.get(ref),
    async put(order) {
      await store.put(order);
      publish(events, { ref: order.ref, requestId: getContext()?.requestId });
    },
    compact: () => store.compact(),
    close: () => store.close(),
    [Symbol.asyncDispose]: () => store.close(),
  };
}
