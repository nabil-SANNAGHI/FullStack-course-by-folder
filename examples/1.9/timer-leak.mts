// file: examples/1.9/timer-leak.mts
import { collect } from "./gc-helper.mts";

// setInterval(fn, ms) calls fn every ms milliseconds until clearInterval(handle).
// The running timer holds fn, so fn's closure (and what it captured) stays reachable.
function every(ms: number, tick: () => void): () => void {
  const handle = setInterval(tick, ms);
  return () => clearInterval(handle); // stop(): the caller must call it
}

function openDashboard(): { stop: () => void; probe: WeakRef<number[]> } {
  const prices: number[] = new Array(100_000).fill(0); // the page's data
  const stop = every(1_000, () => {
    prices[0] = Date.now(); // the tick refreshes the price table
  });
  return { stop, probe: new WeakRef(prices) };
} // the page is closed here: no code reads prices any more

const page = openDashboard();
await collect();
console.log("collected while the timer runs:", page.probe.deref() === undefined);

page.stop();
await collect();
console.log("collected after stop():", page.probe.deref() === undefined);
