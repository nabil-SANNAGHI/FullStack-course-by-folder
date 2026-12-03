// file: examples/1.9/clinic-unsubscribe-fixed.mts
// Fix: the caller keeps an AbortController, which holds no listener after abort().
import { collect } from "./gc-helper.mts";

const priceBus = new EventTarget();

function subscribe(signal: AbortSignal): WeakRef<number[]> {
  const prices: number[] = new Array(100_000).fill(0);
  const onUpdate = (): void => {
    prices[0] = Date.now();
  };
  priceBus.addEventListener("update", onUpdate, { signal }); // removed on abort
  return new WeakRef(prices);
}

const controller = new AbortController();
const probe = subscribe(controller.signal);
controller.abort();
await collect();
console.log("collected after abort():", probe.deref() === undefined);
