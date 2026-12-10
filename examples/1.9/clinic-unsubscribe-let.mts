// file: examples/1.9/clinic-unsubscribe-let.mts
// clinic-unsubscribe.mts, with the caller dropping its reference after unsubscribe().
import { collect } from "./gc-helper.mts";

const priceBus = new EventTarget();

interface Widget {
  unsubscribe: () => void;
  probe: WeakRef<number[]>;
}

function subscribe(): Widget {
  const prices: number[] = new Array(100_000).fill(0);
  const onUpdate = (): void => {
    prices[0] = Date.now();
  };
  priceBus.addEventListener("update", onUpdate);
  const unsubscribe = (): void => priceBus.removeEventListener("update", onUpdate);
  return { unsubscribe, probe: new WeakRef(prices) };
}

let widget: Widget | undefined = subscribe();
const probe = widget.probe; // keep only the WeakRef, not the widget
widget.unsubscribe();
widget = undefined; // the caller drops unsubscribe, onUpdate and prices
await collect();
console.log("collected after widget = undefined:", probe.deref() === undefined);
