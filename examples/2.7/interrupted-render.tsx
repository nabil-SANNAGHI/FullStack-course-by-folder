// file: examples/2.7/interrupted-render.tsx
import { cleanup, sleep } from "./dom.ts";
import { startTransition, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";

// No act(): act renders everything at once. Without it React schedules work as in a
// browser and, during a transition render, yields to other tasks between components.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });

const log: string[] = [];
let setFilter: (value: string) => void = () => {};

function SlowRow({ index, filter }: { index: number; filter: string }) {
  const end = performance.now() + 2;
  while (performance.now() < end) {} // 2 ms of CPU work, like a heavy row
  log.push(`row ${index} (${filter})`);
  return <li>{filter}{index}</li>;
}

function App() {
  const [filter, setF] = useState("a");
  const [clicks, setClicks] = useState(0);
  setFilter = setF;
  log.push(`App render clicks=${clicks} filter=${filter}`);
  useLayoutEffect(() => {
    log.push(`COMMIT clicks=${clicks} filter=${filter}`);
  });
  const rows = Array.from({ length: 40 }, (_, i) => i);
  return (
    <>
      <button onClick={() => setClicks((n) => n + 1)}>{clicks}</button>
      <ul>{rows.map((i) => <SlowRow key={i} index={i} filter={filter} />)}</ul>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
root.render(<App />);
await sleep(200);
log.length = 0; // keep only what happens after the first commit

startTransition(() => setFilter("b")); // non-urgent: about 80 ms of rendering
setTimeout(() => {
  log.push("user clicks");
  container.querySelector("button")?.click(); // a click is an urgent update
}, 10);
await sleep(400);

// Print the log with consecutive row renders folded into one line. Where an
// interrupted render stops varies per run, so print "fewer than 40", not the count.
let rows: string[] = [];
const flush = () => {
  if (rows.length === 0) return;
  const count = rows.length === 40 ? "all 40 rows" : "fewer than 40 rows";
  console.log(`  ${rows[0]} onward: ${count}`);
  rows = [];
};
for (const line of log) {
  if (line.startsWith("row")) rows.push(line);
  else {
    flush();
    console.log(line);
  }
}
flush();
root.unmount();
await sleep(50);
await cleanup();
