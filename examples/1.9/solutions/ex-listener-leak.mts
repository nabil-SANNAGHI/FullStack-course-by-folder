// file: examples/1.9/solutions/ex-listener-leak.mts
// Solution to "Guided: a watch that never ends" (Section 1.9.9), from the starter
// examples/1.9/exercises/ex-listener-leak.mts. Exports only; the demo is in
// ex-listener-leak-demo.mts.
export class WatchedOrder {
  readonly id: string;
  status: "placed" | "shipped";
  constructor(id: string) {
    this.id = id;
    this.status = "placed";
  }
}

// A long-lived target: the app's order-event bus.
export const orderBus = new EventTarget();

// Fix: the caller passes an AbortSignal (Section 1.7.5). When it is aborted, the
// target removes the listener, and with it the closure that holds the order.
export function watchOrder(
  target: EventTarget,
  order: WatchedOrder,
  signal: AbortSignal,
): void {
  target.addEventListener(
    "change",
    () => {
      order.status = "shipped"; // the screen showing this order would redraw here
    },
    { signal },
  );
}
