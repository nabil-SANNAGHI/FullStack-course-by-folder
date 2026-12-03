// file: examples/1.9/clinic-unsubscribe.mts
// Mistake: the listener is removed, but the caller still holds unsubscribe().
import { collect } from "./gc-helper.mts";

const priceBus = new EventTarget(); // lives as long as the app

function subscribe(): { unsubscribe: () => void; probe: WeakRef<number[]> } {
  const prices: number[] = new Array(100_000).fill(0); // the widget's data
  const onUpdate = (): void => {
    prices[0] = Date.now();
  };
  priceBus.addEventListener("update", onUpdate);
  // unsubscribe needs onUpdate to remove it, and onUpdate's closure holds prices.
  const unsubscribe = (): void => priceBus.removeEventListener("update", onUpdate);
  return { unsubscribe, probe: new WeakRef(prices) };
}

const widget = subscribe(); // the caller keeps the returned object
widget.unsubscribe();
await collect();
console.log("collected after unsubscribe():", widget.probe.deref() === undefined);
