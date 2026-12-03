// file: examples/1.9/listener-leak.mts
import { collect } from "./gc-helper.mts";

// A long-lived target, for example a price-update bus that lives as long as the app.
const priceBus = new EventTarget();

function openWidget(signal: AbortSignal): WeakRef<number[]> {
  const prices: number[] = new Array(100_000).fill(0); // the widget's data
  const onUpdate = (): void => {
    prices[0] = Date.now(); // the widget redraws with the new prices
  };
  // The bus holds onUpdate, so prices stays reachable until the listener is removed;
  // the signal option removes it when the signal aborts (Section 1.7.5).
  priceBus.addEventListener("update", onUpdate, { signal });
  return new WeakRef(prices);
}

const controller = new AbortController();
const probe = openWidget(controller.signal);
await collect();
console.log("collected while listening:", probe.deref() === undefined);

controller.abort(); // the widget closes
await collect();
console.log("collected after abort():", probe.deref() === undefined);
