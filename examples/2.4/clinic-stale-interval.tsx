// file: examples/2.4/clinic-stale-interval.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

let ticks = 0; // demo only

// Broken: the interval callback keeps the first render's n (0), so it always sets 1.
function TimerBroken() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      ticks += 1;
      setN(n + 1);
    }, 10);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the mistake on purpose
  return <p>{n}</p>;
}

// Fixed: the updater receives the latest n; the effect reads no reactive value.
function Timer() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      ticks += 1;
      setN((latest) => latest + 1);
    }, 10);
    return () => clearInterval(id);
  }, []);
  return <p>{n}</p>;
}

for (const Component of [TimerBroken, Timer]) {
  ticks = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Component />)); // no <StrictMode>
  await act(() => sleep(55)); // about five 10 ms ticks; the exact number can vary
  console.log(`${Component.name.padEnd(11)} ticks ${ticks}, n ${container.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
