// file: examples/1.9/shared-environment.mts
import { collect } from "./gc-helper.mts";

// One call, two closures: the tick captures prices, stop captures handle.
// Both are linked to the same environment of refreshEvery (Section 1.1.5).
function refreshEvery(ms: number, prices: number[]): () => void {
  const handle = setInterval(() => {
    prices[0] = Date.now();
  }, ms);
  return () => clearInterval(handle);
}

function openDashboard(): { stop: () => void; probe: WeakRef<number[]> } {
  const prices: number[] = new Array(100_000).fill(0);
  return { stop: refreshEvery(1_000, prices), probe: new WeakRef(prices) };
}

const page = openDashboard();
page.stop(); // the timer is gone, but page.stop is still referenced
await collect();
console.log("collected after stop():", page.probe.deref() === undefined);
