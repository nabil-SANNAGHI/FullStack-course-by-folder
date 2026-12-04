// file: examples/1.9/exercises/ex-listener-leak.mts
// Starter for the exercise "Guided: a watch that never ends" (Section 1.9.9). Copy
// this file to examples/1.9/solutions/ex-listener-leak.mts and fix it there.
// Run it with --disable-warning=ExperimentalWarning (queryObjects warns, Section 1.9.3).
import { queryObjects } from "node:v8";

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

// Bug: the listener captures order and is never removed, so the bus keeps every
// watched order alive for as long as the bus lives.
export function watchOrder(target: EventTarget, order: WatchedOrder): void {
  target.addEventListener("change", () => {
    order.status = "shipped"; // the screen showing this order would redraw here
  });
}

function watchMany(count: number): void {
  for (let i = 0; i < count; i += 1) watchOrder(orderBus, new WatchedOrder(`A-${i}`));
}

// Demo. In your copy, move these lines to ex-listener-leak-demo.mts, so a test can
// import the module without printing (Section 1.3.14).
// queryObjects runs a full garbage collection, then counts live WatchedOrder objects.
const live = (): number => queryObjects(WatchedOrder, { format: "count" });
console.log("live before:", live());
watchMany(100); // 100 screens open and close; nothing should keep their orders
console.log("live after 100 watches ended:", live());
