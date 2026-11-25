// file: examples/2.10/timing-noise.tsx
import { cleanup } from "./dom.ts";
import { act, Profiler } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

const ids = Array.from({ length: 2000 }, (_, i) => `A-${String(i + 1).padStart(4, "0")}`);

function OrderList() {
  return (
    <ul>
      {ids.map((id) => (
        <li key={id}>{id}</li>
      ))}
    </ul>
  );
}

// The same mount, three times: wall-clock time and React's count of commits.
const times: number[] = [];
const commits: string[] = [];
for (let run = 0; run < 3; run++) {
  const log = createRenderLog();
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  const start = performance.now();
  await act(() =>
    root.render(
      <Profiler id="list" onRender={log.onRender}>
        <OrderList />
      </Profiler>,
    ),
  );
  times.push(performance.now() - start);
  commits.push(log.lines().join(" "));
  await act(() => root.unmount());
}
// Print comparisons only; the milliseconds themselves differ on every run.
console.log(`three timings equal: ${new Set(times).size === 1}`);
console.log(`three commit logs equal: ${new Set(commits).size === 1} (${commits[0]})`);
await cleanup();
