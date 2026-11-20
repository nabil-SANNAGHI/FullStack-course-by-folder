// file: examples/2.4/stale-interval.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

// A fake clock in place of setInterval, so the run can fire exactly one tick per act.
const clock = new EventTarget();
let setups = 0; // demo only

// Broken: `count` is not listed, so the listener keeps the first render's count (0).
function StaleTicker() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    setups += 1;
    const onTick = () => setCount(count + 1);
    clock.addEventListener("tick", onTick);
    return () => clock.removeEventListener("tick", onTick);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the mistake on purpose
  return <p>{count}</p>;
}

// Fix 1: list `count`; the subscription is replaced after every tick.
function DependencyTicker() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    setups += 1;
    const onTick = () => setCount(count + 1);
    clock.addEventListener("tick", onTick);
    return () => clock.removeEventListener("tick", onTick);
  }, [count]);
  return <p>{count}</p>;
}

// Fix 2: an updater reads the latest count, so the effect reads no reactive value.
function UpdaterTicker() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    setups += 1;
    const onTick = () => setCount((c) => c + 1);
    clock.addEventListener("tick", onTick);
    return () => clock.removeEventListener("tick", onTick);
  }, []);
  return <p>{count}</p>;
}

for (const Ticker of [StaleTicker, DependencyTicker, UpdaterTicker]) {
  setups = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Ticker />)); // no <StrictMode>
  for (let i = 0; i < 3; i += 1) {
    await act(() => clock.dispatchEvent(new Event("tick")));
  }
  console.log(`${Ticker.name.padEnd(16)} after 3 ticks: count ${container.textContent}, `
    + `setups ${setups}`);
  await act(() => root.unmount());
}
await cleanup();
